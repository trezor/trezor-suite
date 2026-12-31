import { fetchWithTimeout } from '@trezor/ward-core';

/** wardd's requests to the WARD Manager and the Quota Manager, each given up after this. */
export const HTTP_TIMEOUT_MS = 5_000;

export const httpFetch = fetchWithTimeout(HTTP_TIMEOUT_MS);
