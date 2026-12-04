use futures::{SinkExt, StreamExt};
use http_body_util::Full;
use hyper::{
    body::{Bytes, Incoming},
    Response as HyperResponse,
};
use hyper_tungstenite::{tungstenite::Message, HyperWebsocket};
use hyper_util::rt::TokioIo;
use log::info;
use std::sync::Arc;
use tokio::{
    net::TcpListener,
    sync::{broadcast::error::RecvError, Mutex, Semaphore},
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

// A websocket peer is one client; more connections than this are refused instead of held open.
const MAX_CONNECTIONS: usize = 32;
// Messages of one connection are handled concurrently, but a peer cannot spawn tasks without bound.
const MAX_IN_FLIGHT_MESSAGES: usize = 16;
// Refused by the websocket layer before a frame is read into memory.
const MAX_MESSAGE_SIZE: usize = 2 * 1024 * 1024;

async fn handle_ws_connection(
    peer: String,
    websocket: HyperWebsocket,
    manager: AdapterManager,
) -> Result<(), ServerError> {
    info!("WebSocket connection: {peer}");

    let websocket = websocket.await?;
    let (ws_write, mut ws_read) = websocket.split();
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
    while let Some(msg) = ws_read.next().await {
        // TODO: panic thrown here when computer suspended (macos?)
        // fallback to empty json. it should fail in handle_message serialization
        let request = msg.unwrap_or(Message::text("{}"));
        let ws_write_method = Arc::clone(&ws_write_method);

        let broadcast_ref = broadcast.clone();
        let manager = manager.clone();
        let permit = match in_flight.clone().try_acquire_owned() {
            Ok(permit) => permit,
            Err(_) => {
                info!("Too many messages in flight on {peer}, dropping the request");
                continue;
            }
        };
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
    }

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
    let connections = Arc::new(Semaphore::new(MAX_CONNECTIONS));

    let mut http = hyper::server::conn::http1::Builder::new();
    http.keep_alive(true);

    loop {
        let (stream, _) = tcp_listener.accept().await?;
        let permit = match connections.clone().try_acquire_owned() {
            Ok(permit) => permit,
            Err(_) => {
                info!("Connection limit reached, refusing a new connection");
                continue;
            }
        };
        let peer = stream.peer_addr()?;
        let manager = manager.clone();
        let ws_token = ws_token.clone();
        let service = hyper::service::service_fn(move |req| {
            handle_http_request(peer.to_string(), req, manager.clone(), ws_token.clone())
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
