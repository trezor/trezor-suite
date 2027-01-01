import { ProviderDisconnectedError, type Transport, createTransport, http, webSocket } from 'viem';

import { RPC_BATCH_SIZE } from '../constants';

export const getTransportType = (url: string) => {
    switch (true) {
        case url.startsWith('http://'):
        case url.startsWith('https://'):
            return http;
        case url.startsWith('ws://'):
        case url.startsWith('wss://'):
            return webSocket;
        default:
            return null;
    }
};

const KEEP_ALIVE_INTERVAL_MS = 30_000;

let createdTransports = 0;

// Closes its socket, and opens no other, once the signal is aborted.
const getWebSocketTransport =
    (url: string, signal: AbortSignal): Transport =>
    parameters => {
        // viem shares one socket among clients with the same URL, keepAlive and reconnect. With an
        // interval of its own, a client gets a socket it can close without cutting off the others.
        const keepAlive = { interval: KEEP_ALIVE_INTERVAL_MS + ++createdTransports };
        // viem can schedule a reconnect before getRpcClient resolves, leaving cleanup no
        // client to close. Let the next request (including a retry) reopen the socket.
        const { config, value } = webSocket(url, { keepAlive, reconnect: false })(parameters);
        let socket: Promise<{ close: () => void }> | undefined;

        const openSocket = async () => {
            try {
                const client = await value!.getRpcClient();
                client.socket.addEventListener(
                    'close',
                    () => {
                        socket = undefined;
                        // Evict the disconnected client from viem's cache.
                        if (!signal.aborted) client.close();
                    },
                    { once: true },
                );

                return client;
            } catch (error) {
                socket = undefined;
                throw error;
            }
        };

        signal.addEventListener('abort', () => {
            socket?.then(openSocket => openSocket.close()).catch(() => {});
        });

        const assertNotAborted = () => {
            if (signal.aborted) {
                throw new ProviderDisconnectedError(new Error('Connection closed'));
            }
        };

        return createTransport(
            {
                ...config,
                // viem opens a socket for any request that has none, a retried one included.
                request: async (args): Promise<any> => {
                    assertNotAborted();
                    socket ??= openSocket();
                    await socket;
                    assertNotAborted();

                    return config.request(args);
                },
            },
            value,
        );
    };

// Requests made in the same tick share one HTTP request, so a history step's hundreds of
// eth_getLogs cost a couple of round trips instead of one each.
export const getTransport = (url: string, signal: AbortSignal) => {
    const transportType = getTransportType(url);

    if (transportType === http) {
        return http(url, { batch: { batchSize: RPC_BATCH_SIZE } });
    }

    return transportType && getWebSocketTransport(url, signal);
};
