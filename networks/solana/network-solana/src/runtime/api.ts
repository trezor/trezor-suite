import {
    DEFAULT_RPC_CONFIG,
    SOLANA_ERROR__JSON_RPC__SERVER_ERROR_SEND_TRANSACTION_PREFLIGHT_FAILURE,
    createDefaultRpcTransport,
    createRpc,
    createSolanaRpcApi,
    createSolanaRpcSubscriptions,
    isJsonRpcPayload,
    mainnet,
} from '@solana/kit';
import type { RpcFromTransport, RpcTransport, SolanaRpcApiFromTransport } from '@solana/kit';

import type { TimerId } from '@trezor/type-utils';
import { removeTrailingSlashes } from '@trezor/utils';

import { RPC_COMMITMENT } from '../constants';
import type {
    ClusterUrl,
    RpcTransportFromClusterUrl,
    RpcTransportMainnet,
    SolanaAPI,
} from '../types';

const DEFAULT_MAX_RPS = 4; // Default maximum requests per second
const DEFAULT_INTERVAL = 1000; // Default interval in milliseconds (1 second)
const DEFAULT_REQUEST_TIMEOUT = 15_000; // Default per-request timeout in milliseconds
const THROTTLE_OPTIONS: ThrottledTransportOptions = {
    maxRps: 4,
    interval: 100,
};

type QueuedRequest<TClusterUrl extends ClusterUrl, TResponse = unknown> = Readonly<{
    config: Parameters<RpcTransportFromClusterUrl<TClusterUrl>>[0];
    reject: (reason?: unknown) => void;
    requestNumber: number;
    resolve: (value: TResponse | PromiseLike<TResponse>) => void;
}>;

type ThrottledTransportOptions = {
    maxRps?: number;
    interval?: number;
    debug?: boolean;
    timeout?: number;
};

/**
 * Throttled RPC transport for Solana.
 *
 * Based on https://github.com/anza-xyz/kit/blob/main/examples/rpc-transport-throttled/src/example.ts
 *
 * Adds a simple fixed-window queue (token bucket style) that limits requests per second (RPS).
 *
 * Safe for use with createSolanaRpcFromTransport.
 */
const getThrottledTransport = <TClusterUrl extends ClusterUrl>(
    originalTransport: RpcTransportFromClusterUrl<TClusterUrl>,
    {
        maxRps = DEFAULT_MAX_RPS,
        interval = DEFAULT_INTERVAL,
        debug = false,
        timeout = DEFAULT_REQUEST_TIMEOUT,
    }: ThrottledTransportOptions = {},
): RpcTransportFromClusterUrl<TClusterUrl> => {
    /**
     * Keep track of how many more requests are allowed to be made in the current 1 second span.
     */
    let requestBudgetRemaining = maxRps;
    /**
     * When the first request is made, schedule a reset of the request budget for 1 second from now,
     * and store the timer of that scheduled reset here.
     */
    let pendingQueueRunTimerId: TimerId | undefined;
    /**
     * Keep a queue of requests and resolve/reject functions.
     */
    const queuedRequests: QueuedRequest<TClusterUrl, any>[] = [];
    const processQueue = () => {
        if (requestBudgetRemaining === 0) {
            return;
        }
        if (debug) {
            console.warn('[transport] Processing request queue', {
                numQueuedRequests: queuedRequests.length,
            });
        }
        while (queuedRequests.length && requestBudgetRemaining > 0) {
            const request = queuedRequests.shift()!;
            if (debug) {
                console.warn(`[transport] Processing request ${request.requestNumber}`, {
                    requestBudgetRemaining,
                });
            }
            if (request.config.signal?.aborted) {
                if (debug) {
                    console.warn(`[transport] Skipping aborted request ${request.requestNumber}`);
                }
                continue;
            }
            if (debug) {
                console.warn(`[transport] Starting request ${request.requestNumber}`);
            }
            /**
             * When a request's slot comes up, delegate it to the underlying transport.
             */
            const timeoutSignal = AbortSignal.timeout(timeout);
            const signal = request.config.signal
                ? AbortSignal.any([request.config.signal, timeoutSignal])
                : timeoutSignal;
            originalTransport({ ...request.config, signal })
                .then(request.resolve)
                .catch(request.reject);
            requestBudgetRemaining--;
            if (pendingQueueRunTimerId === undefined) {
                if (debug) {
                    console.warn(
                        `[transport] Setting request budget reset deadline for ${interval} ms from now`,
                    );
                }
                pendingQueueRunTimerId = setTimeout(() => {
                    if (debug) {
                        console.warn('[transport] Replenishing request budget');
                    }
                    pendingQueueRunTimerId = undefined;
                    requestBudgetRemaining = maxRps;
                    processQueue();
                }, interval);
            }
        }
    };
    let requestCount = 0;

    /**
     * Whenever the throttling transport is called, return a promise for the response, to be
     * resolved by the rate-limiting request queue processor.
     */
    const throttledTransport = <TResponse>(
        config: Parameters<RpcTransportFromClusterUrl<TClusterUrl>>[0],
    ): Promise<TResponse> =>
        new Promise<TResponse>((resolve, reject) => {
            queuedRequests.push({
                config,
                reject,
                requestNumber: ++requestCount,
                resolve,
            });

            if (config.signal) {
                config.signal.addEventListener('abort', function () {
                    reject(this.reason);
                });
            }

            processQueue();
        });

    return throttledTransport as RpcTransportFromClusterUrl<TClusterUrl>;
};

// kit's createSolanaRpcFromTransport defaults every call without an explicit commitment to `confirmed`
export const createRpcFromTransport = <TTransport extends RpcTransport>(transport: TTransport) =>
    createRpc({
        api: createSolanaRpcApi<SolanaRpcApiFromTransport<TTransport>>({
            ...DEFAULT_RPC_CONFIG,
            defaultCommitment: RPC_COMMITMENT,
        }),
        transport,
    }) as RpcFromTransport<SolanaRpcApiFromTransport<TTransport>, TTransport>;

// Blink Labs' MEV-protected relay on the same backend host; it accepts only `sendTransaction`.
const MEV_RELAY_PATH = '/send/mev';

const createTransport = (url: string, userAgent: string) =>
    createDefaultRpcTransport({
        url: mainnet(url),
        headers: { 'User-Agent': userAgent },
    });

const createThrottledRpcFromTransport = (transport: RpcTransportMainnet, timeout: number) => {
    const throttledTransport = getThrottledTransport(transport, {
        ...THROTTLE_OPTIONS,
        timeout,
    }) as RpcTransportMainnet;

    return createRpcFromTransport(throttledTransport);
};

const createThrottledRpc = (url: string, userAgent: string, timeout: number) =>
    createThrottledRpcFromTransport(createTransport(url, userAgent), timeout);

export const getApi = (url: string, userAgent: string, timeout = DEFAULT_REQUEST_TIMEOUT) => {
    const clusterUrl = mainnet(url);

    const api = {
        clusterUrl,
        rpc: createThrottledRpc(url, userAgent, timeout),
        rpcSubscriptions: createSolanaRpcSubscriptions(mainnet(url.replace('http', 'ws')), {
            intervalMs: 60 * 60 * 1000,
        }),
    };

    return api;
};

export const getMevRelayUrl = (clusterUrl: string) =>
    `${removeTrailingSlashes(clusterUrl)}${MEV_RELAY_PATH}`;

// The relay reports a failed preflight simulation without its `data`, which kit destructures
// unconditionally, so the real failure would surface as a TypeError instead.
const addMissingPreflightFailureData = <TResponse>(response: TResponse): TResponse => {
    if (typeof response !== 'object' || response === null || !('error' in response)) {
        return response;
    }
    const { error } = response;
    if (
        typeof error !== 'object' ||
        error === null ||
        !('code' in error) ||
        Number(error.code) !==
            SOLANA_ERROR__JSON_RPC__SERVER_ERROR_SEND_TRANSACTION_PREFLIGHT_FAILURE ||
        'data' in error
    ) {
        return response;
    }

    return { ...response, error: { ...error, data: {} } };
};

// `sendAndConfirmTransaction` also polls `getEpochInfo` and `getSignatureStatuses` through this
// RPC, so only the broadcast is routed to the relay and everything else stays on the backend.
export const getMevRelayApi = (
    api: SolanaAPI,
    userAgent: string,
    timeout = DEFAULT_REQUEST_TIMEOUT,
): SolanaAPI => {
    const backendTransport = createTransport(api.clusterUrl, userAgent);
    const relayUrlTransport = createTransport(getMevRelayUrl(api.clusterUrl), userAgent);
    const relayTransport = async <TResponse>(config: Parameters<RpcTransport>[0]) =>
        addMissingPreflightFailureData(await relayUrlTransport<TResponse>(config));
    const routedTransport = (<TResponse>(config: Parameters<RpcTransport>[0]) =>
        isJsonRpcPayload(config.payload) && config.payload.method === 'sendTransaction'
            ? relayTransport<TResponse>(config)
            : backendTransport<TResponse>(config)) as RpcTransportMainnet;

    return { ...api, rpc: createThrottledRpcFromTransport(routedTransport, timeout) };
};

export const selectSolanaConnection = (url?: string, userAgent?: string) => {
    if (!url) throw new Error('RPC URL is required');

    try {
        const transport = createDefaultRpcTransport({
            url,
            headers: { 'User-Agent': userAgent || '' },
        });

        return createRpcFromTransport(transport);
    } catch {
        throw new Error('Connection failed. Check your RPC URL and try again.');
    }
};
