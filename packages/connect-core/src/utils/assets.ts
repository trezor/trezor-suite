import fetch from 'cross-fetch';
import { promises as fs } from 'fs';

import { httpRequest as browserHttpRequest } from './assetUtils';
import type { HttpRequestReturnType, HttpRequestType } from './assetsTypes';

if (global && typeof global.fetch !== 'function') {
    global.fetch = fetch;
}

/**
 * Http request wrapper for Node.js and Suite Desktop, that also reads files from a local path.
 *
 * ATTENTION !!! For suite-native, see assets.native.ts
 * (automatically replaced by bundler, no explicit import)
 */
export function httpRequest<T extends HttpRequestType>(
    url: string,
    type: T,
    options?: RequestInit,
): Promise<HttpRequestReturnType<T>> {
    return /^https?/.test(url)
        ? browserHttpRequest(url, type, options)
        : (fs.readFile(url) as Promise<HttpRequestReturnType<T>>);
}
