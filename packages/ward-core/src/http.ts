/**
 * The fetch the WARD network clients take. The caller decides how long a request may take, as for
 * Suite's Quota Manager client.
 */
export type HttpFetch = (
    url: string,
    init: { method: 'GET' | 'POST'; headers?: Record<string, string>; body?: string },
) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

/** `fetch` that gives up on a request after `timeoutMs`. */
export const fetchWithTimeout =
    (timeoutMs: number): HttpFetch =>
    (url, init) =>
        fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
