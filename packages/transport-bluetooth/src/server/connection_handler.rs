use futures::{SinkExt, Stream, StreamExt};
use http_body_util::Full;
use hyper::{
    body::{Bytes, Incoming},
    Response as HyperResponse,
};
use hyper_tungstenite::{tungstenite::Message, HyperWebsocket};
use hyper_util::rt::{TokioIo, TokioTimer};
use log::info;
use std::sync::Arc;
use tokio::{
    net::TcpListener,
    sync::{broadcast::error::RecvError, Mutex, OwnedSemaphorePermit, Semaphore},
};

use crate::server::{
    adapter_manager::{AdapterError, AdapterManager},
    connection_broadcast::{ConnectionBroadcast, ConnectionBroadcastError},
    handle_message,
    types::ChannelMessage,
    utils,
};

#[derive(Debug, thiserror::Error)]
pub enum ServerError {
    #[error("WebSocketError: {0}")]
    WebSocket(#[from] hyper_tungstenite::tungstenite::Error),

    #[error("HTTPError: {0}")]
    Http(#[from] hyper::Error),

    #[error("IOError: {0}")]
    Io(#[from] std::io::Error),

    #[error("ConnectionBroadcastError: {0}")]
    ConnectionBroadcast(#[from] ConnectionBroadcastError),

    #[error("AdapterManagerError: {0}")]
    AdapterManager(#[from] AdapterError),
}

// A websocket peer is one client; more than this are refused instead of held open. The limit
// applies twice: to sockets that have not upgraded to a websocket yet, and to open websocket
// sessions (a socket gives up its connection slot once it upgrades).
const MAX_CONNECTIONS: usize = 32;
// Messages of one connection are handled concurrently, but a peer cannot spawn tasks without bound;
// further messages are not read until a slot frees up.
const MAX_IN_FLIGHT_MESSAGES: usize = 16;
// A socket that has not sent its request headers by then is closed, so idle sockets without
// the token cannot hold the connection slots. Also closes idle keep-alive sockets.
const HEADER_READ_TIMEOUT: std::time::Duration = std::time::Duration::from_secs(5);
// Refused by the websocket layer before a frame is read into memory.
// Largest request is a 244-byte `write` (~1 KB of JSON); this leaves 60x headroom.
const MAX_MESSAGE_SIZE: usize = 64 * 1024;

// Passes each message with a permit of `in_flight` to `handle` until the stream ends; the handler
// keeps the permit while it works. Waits for a free slot before reading the next message: TCP flow
// control then throttles the peer and no request is lost. The semaphore is never closed, so this
// only ends with the stream.
async fn read_messages<S, F>(mut messages: S, in_flight: Arc<Semaphore>, mut handle: F)
where
    S: Stream + Unpin,
    F: FnMut(S::Item, OwnedSemaphorePermit),
{
    loop {
        let Ok(permit) = in_flight.clone().acquire_owned().await else {
            break;
        };
        let Some(msg) = messages.next().await else {
            break;
        };
        handle(msg, permit);
    }
}

async fn handle_ws_connection(
    peer: String,
    websocket: HyperWebsocket,
    manager: AdapterManager,
) -> Result<(), ServerError> {
    info!("WebSocket connection: {peer}");

    let websocket = websocket.await?;
    let (ws_write, ws_read) = websocket.split();
    let broadcast = ConnectionBroadcast::new(peer.clone())?;
    let mut receiver = broadcast.subscribe();
    // A peer cannot spawn unbounded work by sending messages faster than they are handled.
    let in_flight = Arc::new(Semaphore::new(MAX_IN_FLIGHT_MESSAGES));

    manager.add_listener(broadcast.clone()).await;

    // create websocket stream mutex to be shared between two threads
    let ws_write = Arc::new(Mutex::new(ws_write));

    // start thread and listen for ChannelMessages emitted by current connection processes
    let ws_write_event = ws_write.clone();
    let ws_write_peer = peer.clone();
    let channel_message_listener = tokio::spawn(async move {
        loop {
            let event = match receiver.recv().await {
                Ok(event) => event,
                Err(RecvError::Lagged(skipped)) => {
                    info!("ChannelMessage listener lagged, {skipped} events skipped");
                    continue;
                }
                Err(RecvError::Closed) => break,
            };

            match event {
                ChannelMessage::Notification(event) => {
                    info!("Sending notification to peer {ws_write_peer}");
                    let response = match serde_json::to_string(&event) {
                        Ok(json) => json,
                        Err(err) => {
                            info!("Error serialize notification {err:?}");
                            continue;
                        }
                    };

                    let mut ws = ws_write_event.lock().await;
                    if let Err(err) = ws.send(response.into()).await {
                        info!("Error sending notification {err:?}");
                    };
                }
                _ => {
                    info!("ChannelMessage listener {event:?}");
                }
            }
        }
    });

    // in current thread keep listening for incoming websocket messages
    let ws_write_method = ws_write.clone();
    read_messages(ws_read, in_flight, |msg, permit| {
        // TODO: panic thrown here when computer suspended (macos?)
        // fallback to empty json. it should fail in handle_message serialization
        let request = msg.unwrap_or(Message::text("{}"));
        let ws_write_method = Arc::clone(&ws_write_method);

        let broadcast_ref = broadcast.clone();
        let manager = manager.clone();
        // spawn new thread and process request
        tokio::spawn(async move {
            let _permit = permit;
            let response = handle_message(request.clone(), broadcast_ref, manager).await;
            match response {
                Some(response) => {
                    let mut ws = ws_write_method.lock().await;
                    if let Err(err) = ws.send(response).await {
                        info!("Error response to ws {err:?}");
                    };
                }
                None => {
                    info!("No response request {request:?}");
                }
            }
        });
    })
    .await;

    // peer disconnected
    manager.remove_listener(&broadcast).await;
    channel_message_listener.abort();

    info!("Closing websocket connection");

    Ok(())
}

pub const INDEX_HTML: &str = if cfg!(debug_assertions) {
    include_str!("../../build/index.html")
} else {
    "ok"
};

async fn handle_http_request(
    peer: String,
    req: hyper::Request<Incoming>,
    manager: AdapterManager,
    ws_token: Arc<Option<String>>,
    sessions: Arc<Semaphore>,
) -> Result<HyperResponse<Full<Bytes>>, ServerError> {
    let is_token_valid = match ws_token.as_deref() {
        Some(expected_token) => req
            .headers()
            .get("authorization")
            .and_then(|value| value.to_str().ok())
            .and_then(|value| value.strip_prefix("Bearer "))
            .is_some_and(|token| token == expected_token),
        None => true,
    };

    if !is_token_valid {
        info!("Missing or invalid Authorization token");
        info!("- Peer: {peer}");

        // Stealth rejection: return error to close the connection without sending a response
        return Err(ServerError::Io(std::io::Error::new(
            std::io::ErrorKind::ConnectionReset,
            "",
        )));
    }

    if hyper_tungstenite::is_upgrade_request(&req) {
        let Ok(session) = sessions.try_acquire_owned() else {
            info!("WebSocket session limit reached, refusing {peer}");
            let mut response = HyperResponse::new(Full::<Bytes>::from("Too many connections"));
            *response.status_mut() = hyper::StatusCode::SERVICE_UNAVAILABLE;
            return Ok(response);
        };
        let websocket_config = hyper_tungstenite::tungstenite::protocol::WebSocketConfig::default()
            .max_message_size(Some(MAX_MESSAGE_SIZE))
            .max_frame_size(Some(MAX_MESSAGE_SIZE));
        let (response, websocket) = match hyper_tungstenite::upgrade(req, Some(websocket_config)) {
            Ok(r) => r,
            Err(e) => {
                info!("Failed to upgrade WebSocket: {e:?}");
                return Ok(HyperResponse::new(Full::<Bytes>::from("Upgrade failed")));
            }
        };
        tokio::spawn(async move {
            let _session = session;
            if let Err(err) = handle_ws_connection(peer.clone(), websocket, manager).await {
                log::error!("WebSocket connection error for peer {peer}: {err:?}");

                match err {
                    ServerError::WebSocket(ws_err) => {
                        log::debug!("WebSocket protocol error: {ws_err}");
                    }
                    ServerError::Io(io_err) => {
                        log::warn!("IO error in WebSocket connection: {io_err}");
                    }
                    ServerError::Http(http_err) => {
                        log::warn!("HTTP error in WebSocket connection: {http_err}");
                    }
                    ServerError::ConnectionBroadcast(err) => {
                        log::warn!("ConnectionBroadcastError {err}");
                    }
                    ServerError::AdapterManager(adapter_err) => {
                        log::warn!("AdapterManagerError {adapter_err}");
                    }
                }
            }
        });
        Ok(response)
    } else {
        Ok(HyperResponse::new(Full::<Bytes>::from(INDEX_HTML)))
    }
}

pub async fn start_server(address: &str) -> Result<(), ServerError> {
    let tcp_listener = TcpListener::bind(&address).await?;
    info!("Version: {} Listening on: {}", utils::APP_VERSION, address);

    let ws_token = Arc::new(match std::env::var("TREZOR_BLUETOOTH_AUTH_TOKEN") {
        Ok(token) if !token.trim().is_empty() => Some(token),
        _ => {
            if cfg!(debug_assertions) {
                log::warn!("WebSocket auth disabled");
                None
            } else {
                return Err(ServerError::Io(std::io::Error::new(
                    std::io::ErrorKind::InvalidInput,
                    "TREZOR_BLUETOOTH_AUTH_TOKEN is missing",
                )));
            }
        }
    });

    let manager = AdapterManager::new().await?;
    serve(tcp_listener, manager, ws_token).await
}

// Accepts connections on a bound listener; split from `start_server` so tests can run it on a
// random port with their own token.
async fn serve(
    tcp_listener: TcpListener,
    manager: AdapterManager,
    ws_token: Arc<Option<String>>,
) -> Result<(), ServerError> {
    let connections = Arc::new(Semaphore::new(MAX_CONNECTIONS));
    let sessions = Arc::new(Semaphore::new(MAX_CONNECTIONS));

    let mut http = hyper::server::conn::http1::Builder::new();
    http.keep_alive(true);
    // without a timer hyper silently drops its default header read timeout
    http.timer(TokioTimer::new());
    http.header_read_timeout(HEADER_READ_TIMEOUT);

    loop {
        // one failed accept must not stop the server
        let (stream, peer) = match tcp_listener.accept().await {
            Ok(accepted) => accepted,
            Err(err) => {
                // ECONNABORTED (macOS) / WSAECONNRESET (Windows): one peer reset before accept;
                // the next socket can be accepted at once
                let peer_reset = matches!(
                    err.kind(),
                    std::io::ErrorKind::ConnectionAborted | std::io::ErrorKind::ConnectionReset
                );
                if !peer_reset {
                    info!("Failed to accept a connection: {err:?}");
                    // EMFILE/ENFILE persist until a socket closes; do not spin
                    tokio::time::sleep(std::time::Duration::from_millis(50)).await;
                }
                continue;
            }
        };
        let permit = match connections.clone().try_acquire_owned() {
            Ok(permit) => permit,
            Err(_) => {
                info!("Connection limit reached, refusing a new connection");
                continue;
            }
        };
        let manager = manager.clone();
        let ws_token = ws_token.clone();
        let sessions = sessions.clone();
        let service = hyper::service::service_fn(move |req| {
            handle_http_request(
                peer.to_string(),
                req,
                manager.clone(),
                ws_token.clone(),
                sessions.clone(),
            )
        });

        let connection = http
            .serve_connection(TokioIo::new(stream), service)
            .with_upgrades();

        tokio::spawn(async move {
            let _permit = permit;
            if let Err(err) = connection.await {
                info!("HTTP connection error {err:?}");
            }
        });
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::{net::SocketAddr, time::Duration};
    use tokio::{
        io::{AsyncReadExt, AsyncWriteExt},
        net::TcpStream,
    };

    const TOKEN: &str = "secret";

    async fn spawn_server() -> SocketAddr {
        let listener = TcpListener::bind("127.0.0.1:0").await.expect("bind");
        let addr = listener.local_addr().expect("local addr");
        let manager = AdapterManager::new().await.expect("manager");
        tokio::spawn(serve(listener, manager, Arc::new(Some(TOKEN.to_string()))));
        addr
    }

    // Sends an authenticated websocket handshake and returns the socket with the status line,
    // or `None` when the server closed the socket without a response.
    async fn handshake(addr: SocketAddr) -> (TcpStream, Option<String>) {
        let mut stream = TcpStream::connect(addr).await.expect("connect");
        let request = format!(
            "GET / HTTP/1.1\r\nHost: {addr}\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\
             Sec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\
             Authorization: Bearer {TOKEN}\r\n\r\n"
        );
        if stream.write_all(request.as_bytes()).await.is_err() {
            return (stream, None);
        }
        let mut head = Vec::new();
        let mut byte = [0u8; 1];
        while !head.ends_with(b"\r\n\r\n") {
            match stream.read(&mut byte).await {
                Ok(1) => head.push(byte[0]),
                _ => return (stream, None),
            }
        }
        let head = String::from_utf8(head).expect("utf8 headers");
        let status = head.lines().next().map(str::to_string);
        (stream, status)
    }

    // The server frees slots asynchronously, so a refusal right after a slot was released
    // is retried for a while.
    async fn handshake_until(addr: SocketAddr, expected: &str) -> TcpStream {
        for _ in 0..100 {
            let (stream, status) = handshake(addr).await;
            if status.as_deref().is_some_and(|s| s.starts_with(expected)) {
                return stream;
            }
            tokio::time::sleep(Duration::from_millis(20)).await;
        }
        panic!("no `{expected}` response");
    }

    #[tokio::test]
    async fn websocket_sessions_are_capped() {
        let addr = spawn_server().await;

        let mut sessions = Vec::new();
        for _ in 0..MAX_CONNECTIONS {
            let (stream, status) = handshake(addr).await;
            assert_eq!(status.as_deref(), Some("HTTP/1.1 101 Switching Protocols"));
            sessions.push(stream);
        }

        // upgraded sockets hold a session slot, not a connection slot
        handshake_until(addr, "HTTP/1.1 503").await;

        // a closed session frees its slot
        drop(sessions.pop());
        handshake_until(addr, "HTTP/1.1 101").await;
    }

    #[tokio::test]
    async fn idle_sockets_are_closed_and_free_their_slots() {
        let addr = spawn_server().await;

        let mut idle = Vec::new();
        for _ in 0..MAX_CONNECTIONS {
            idle.push(TcpStream::connect(addr).await.expect("connect"));
        }

        for mut stream in idle {
            let mut buf = Vec::new();
            let closed =
                tokio::time::timeout(HEADER_READ_TIMEOUT * 2, stream.read_to_end(&mut buf)).await;
            assert!(closed.is_ok(), "idle socket was not closed");
        }

        handshake_until(addr, "HTTP/1.1 101").await;
    }

    #[tokio::test]
    async fn reset_sockets_do_not_stop_the_server() {
        let addr = spawn_server().await;

        for _ in 0..50 {
            let stream = TcpStream::connect(addr).await.expect("connect");
            stream.set_zero_linger().expect("linger");
            drop(stream);
        }

        handshake_until(addr, "HTTP/1.1 101").await;
    }

    #[tokio::test]
    async fn a_socket_above_the_connection_limit_is_closed_at_once() {
        let addr = spawn_server().await;

        let mut idle = Vec::new();
        for _ in 0..MAX_CONNECTIONS {
            idle.push(TcpStream::connect(addr).await.expect("connect"));
        }

        // closed long before the header timeout would close it
        let mut extra = TcpStream::connect(addr).await.expect("connect");
        let mut buf = Vec::new();
        let closed =
            tokio::time::timeout(Duration::from_secs(1), extra.read_to_end(&mut buf)).await;
        assert!(closed.is_ok(), "the socket above the limit was held open");
    }

    #[tokio::test]
    async fn a_message_above_the_size_limit_closes_the_websocket() {
        let addr = spawn_server().await;

        // control: a message within the limit is answered
        let mut stream = handshake_until(addr, "HTTP/1.1 101").await;
        stream
            .write_all(&[0x81, 0x84, 0, 0, 0, 0, b'P', b'I', b'N', b'G'])
            .await
            .expect("write PING");
        let mut pong = [0u8; 6];
        tokio::time::timeout(Duration::from_secs(2), stream.read_exact(&mut pong))
            .await
            .expect("no PONG")
            .expect("read PONG");
        assert_eq!(pong, [0x81, 0x04, b'P', b'O', b'N', b'G']);

        // refused from the frame header, before the payload is read
        let mut stream = handshake_until(addr, "HTTP/1.1 101").await;
        // masked text frame header announcing the length, zero mask key
        let mut header = vec![0x81, 0xFF];
        header.extend_from_slice(&(MAX_MESSAGE_SIZE as u64 + 1).to_be_bytes());
        header.extend_from_slice(&[0; 4]);
        stream.write_all(&header).await.expect("write frame header");
        let mut buf = Vec::new();
        let closed =
            tokio::time::timeout(Duration::from_secs(2), stream.read_to_end(&mut buf)).await;
        assert!(closed.is_ok(), "the websocket stayed open");
    }

    #[tokio::test]
    async fn messages_are_not_read_while_the_in_flight_limit_is_reached() {
        use std::sync::atomic::{AtomicUsize, Ordering};

        let read = Arc::new(AtomicUsize::new(0));
        let counter = read.clone();
        let messages = futures::stream::iter(0..).inspect(move |_| {
            counter.fetch_add(1, Ordering::SeqCst);
        });
        // the handler keeps every permit until the test drops it
        let (permits_tx, mut permits) = tokio::sync::mpsc::unbounded_channel();
        let reader = tokio::spawn(read_messages(
            messages,
            Arc::new(Semaphore::new(MAX_IN_FLIGHT_MESSAGES)),
            move |_, permit| {
                permits_tx.send(permit).expect("send permit");
            },
        ));

        let mut held = Vec::new();
        for _ in 0..MAX_IN_FLIGHT_MESSAGES {
            held.push(permits.recv().await.expect("permit"));
        }
        tokio::time::sleep(Duration::from_millis(50)).await;
        assert_eq!(read.load(Ordering::SeqCst), MAX_IN_FLIGHT_MESSAGES);
        assert!(
            permits.try_recv().is_err(),
            "a message was handled above the limit"
        );

        // a finished handler lets the next message be read
        drop(held.pop());
        let next = tokio::time::timeout(Duration::from_secs(1), permits.recv()).await;
        assert!(next.is_ok(), "no message was read after a slot was freed");
        assert_eq!(read.load(Ordering::SeqCst), MAX_IN_FLIGHT_MESSAGES + 1);

        reader.abort();
    }
}
