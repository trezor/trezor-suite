import type { HttpFetch } from './http';
import {
    QuotaManagerError,
    WARD_STORAGE_INCREMENT,
    WARD_STORAGE_RESERVE,
    askOwnerStorage,
    wardStorageNeed,
} from './quota';

const ownerId = '72SjeQ9enN4wz1d553Cpng';

const quotaManager = (
    routes: Record<string, (body: any) => { status: number; body: unknown }>,
): HttpFetch & { sent: { route: string; body: any }[] } => {
    const sent: { route: string; body: any }[] = [];
    const fetch: HttpFetch = (url, init) => {
        const route = new URL(url).pathname.replace(/^\/qm/, '');
        const body = JSON.parse(init.body ?? 'null');
        sent.push({ route, body });
        const handler = routes[route];
        const reply = handler ? handler(body) : { status: 404, body: { error: 'Not found' } };

        return Promise.resolve({
            ok: reply.status < 400,
            status: reply.status,
            json: () => Promise.resolve(reply.body),
        });
    };

    return Object.assign(fetch, { sent });
};

const QM_URL = 'http://quota.test/qm/';

describe('wardStorageNeed', () => {
    it('asks for a first increment when the owner has no storage', () => {
        expect(wardStorageNeed({ storedBytes: 0, limitBytes: null })).toBe(WARD_STORAGE_INCREMENT);
    });

    it('asks for nothing while the reserve is left', () => {
        expect(
            wardStorageNeed({ storedBytes: 1000, limitBytes: 1000 + WARD_STORAGE_RESERVE }),
        ).toBe(0);
    });

    it('asks for enough whole increments to get back above the reserve', () => {
        expect(wardStorageNeed({ storedBytes: 200_000, limitBytes: 64 * 1024 })).toBe(
            3 * WARD_STORAGE_INCREMENT,
        );
    });

    it('asks for an increment after a refusal, even if the estimate fits', () => {
        expect(wardStorageNeed({ storedBytes: 0, limitBytes: 1 << 20, refused: true })).toBe(
            WARD_STORAGE_INCREMENT,
        );
    });
});

describe('askOwnerStorage', () => {
    it('reads a limit, no quota, and the older 404 reply', async () => {
        const answers = [
            { status: 200, body: { status: 'Allocated', totalSpace: 5 } },
            { status: 200, body: { status: 'NoQuota' } },
            { status: 404, body: { error: 'OwnerNotFound' } },
        ];
        const fetch = quotaManager({ '/storage/ask': () => answers.shift()! });
        const opts = { quotaManagerUrl: QM_URL, fetch };
        expect(await askOwnerStorage(opts, ownerId)).toBe(5);
        expect(await askOwnerStorage(opts, ownerId)).toBe(null);
        expect(await askOwnerStorage(opts, ownerId)).toBe(null);
        expect(fetch.sent[0]).toEqual({ route: '/storage/ask', body: { ownerId } });
    });

    it('reports an unreachable Quota Manager', async () => {
        const opts = { quotaManagerUrl: QM_URL, fetch: () => Promise.reject(new Error('down')) };
        await expect(askOwnerStorage(opts, ownerId)).rejects.toBeInstanceOf(QuotaManagerError);
    });
});
