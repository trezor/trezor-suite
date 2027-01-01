// Storage for the WARD owner on Suite Sync. The relay admits only owners the Quota Manager holds a
// storage limit for. wardd asks for the limit and reports what the owner needs (`needBytes`); the
// wallet integration, which holds the device's delegated Suite Sync key, funds it with Suite Sync's
// own Quota Manager client.
import type { HttpFetch } from './http';

/** How much the WARD owner asks for at a time. A transition record is a few kilobytes at most. */
export const WARD_STORAGE_INCREMENT = 64 * 1024;

/** Allocate again once less than this is left, so that a write never waits for an allocation. */
export const WARD_STORAGE_RESERVE = 16 * 1024;

/**
 * How many bytes to allocate now, for an owner that stores about `storedBytes` and may store
 * `limitBytes` (null: no storage at all). Zero when the owner has enough.
 */
export const wardStorageNeed = ({
    storedBytes,
    limitBytes,
    refused,
}: {
    storedBytes: number;
    limitBytes: number | null;
    refused?: boolean;
}): number => {
    if (limitBytes === null) return WARD_STORAGE_INCREMENT;
    if (refused || storedBytes + WARD_STORAGE_RESERVE > limitBytes) {
        const short = storedBytes + WARD_STORAGE_RESERVE - limitBytes;

        return Math.max(1, Math.ceil(short / WARD_STORAGE_INCREMENT)) * WARD_STORAGE_INCREMENT;
    }

    return 0;
};

/** No answer, or an answer that is not the Quota Manager's. */
export class QuotaManagerError extends Error {
    name = 'QuotaManagerError';
}

export interface QuotaManagerOptions {
    quotaManagerUrl: string;
    fetch: HttpFetch;
}

// The Quota Manager answers this version with `NoQuota` rather than 404; both are understood.
const CLIENT_VERSION = '26.4.0';

const post = async (
    opts: QuotaManagerOptions,
    route: string,
    body: Record<string, unknown>,
): Promise<{ status: number; body: Record<string, unknown> }> => {
    const url = new URL(route.replace(/^\//, ''), opts.quotaManagerUrl.replace(/\/?$/, '/'));
    let res: Awaited<ReturnType<HttpFetch>>;
    try {
        res = await opts.fetch(url.toString(), {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'suite-version': CLIENT_VERSION },
            body: JSON.stringify(body),
        });
    } catch (e) {
        throw new QuotaManagerError(`Quota Manager ${url}: ${String(e)}`);
    }
    const parsed: unknown = await res.json().catch(() => null);
    if (typeof parsed !== 'object' || parsed === null) {
        throw new QuotaManagerError(`Quota Manager ${url}: HTTP ${res.status} without a JSON body`);
    }

    return { status: res.status, body: parsed as Record<string, unknown> };
};

/** The owner's storage limit in bytes, or null when the Quota Manager holds none for it. */
export const askOwnerStorage = async (
    opts: QuotaManagerOptions,
    ownerId: string,
): Promise<number | null> => {
    const { status, body } = await post(opts, '/storage/ask', { ownerId });
    if (status === 200 && body.status === 'NoQuota') return null;
    if (status === 404 && body.error === 'OwnerNotFound') return null;
    if (status === 200 && body.status === 'Allocated' && typeof body.totalSpace === 'number') {
        return body.totalSpace;
    }
    throw new QuotaManagerError(`unexpected /storage/ask reply: HTTP ${status}`);
};
