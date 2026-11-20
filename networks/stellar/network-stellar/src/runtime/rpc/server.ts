import { rpc } from '@stellar/stellar-sdk';

import type { StellarRpcServer } from '../../types/rpc';

/** `timeoutMs` bounds each request; without it the SDK waits as long as the connection lasts. */
export const getStellarRpcServer = (
    url: string,
    userAgent?: string,
    timeoutMs?: number,
): StellarRpcServer =>
    new rpc.Server(url, {
        allowHttp: url.startsWith('http://'),
        headers: userAgent ? { 'User-Agent': userAgent } : undefined,
        timeout: timeoutMs,
    });
