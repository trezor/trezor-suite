import type { PerfBaselineDocument } from './store';
import {
    baselineUrl,
    fetchBaselineDocument,
    fetchStoreText,
    mergeStoredBaseline,
} from './storeReader';

const document: PerfBaselineDocument = {
    updatedAt: '2026-09-18T00:12:00.000Z',
    platform: 'desktop',
    branch: 'develop',
    commitId: 'abc1234',
    run: '1840',
    measurements: {
        home: { 'browser:totalBlockingTimeMs': 380, 'browser:interactionDurationMs': 900 },
    },
};

const respondWith = (status: number, body: string) => () =>
    Promise.resolve({
        ok: status >= 200 && status < 300,
        status,
        text: () => Promise.resolve(body),
    });

describe('baselineUrl', () => {
    it('points at the public object, which needs no credentials', () => {
        expect(baselineUrl('web', 'develop')).toBe(
            'https://dev.suite.sldev.cz/e2e/perf/v1/baseline/web/develop/latest.json',
        );
    });
});

describe('fetchStoreText', () => {
    it('reads an object that is there', async () => {
        await expect(fetchStoreText('https://x/y', respondWith(200, 'a\nb'))).resolves.toEqual({
            status: 'ok',
            text: 'a\nb',
        });
    });

    it('treats a 403 as unavailable: the bucket answers a missing key with 404', async () => {
        await expect(fetchStoreText('https://x/y', respondWith(403, ''))).resolves.toEqual({
            status: 'unavailable',
            reason: 'HTTP 403',
        });
    });
});

describe('fetchBaselineDocument', () => {
    it('loads a sealed baseline', async () => {
        await expect(
            fetchBaselineDocument('desktop', 'develop', respondWith(200, JSON.stringify(document))),
        ).resolves.toMatchObject({ status: 'loaded', document });
    });

    it('treats a missing object as "no baseline yet", not as an error', async () => {
        await expect(
            fetchBaselineDocument('desktop', 'develop', respondWith(404, '')),
        ).resolves.toMatchObject({ status: 'absent' });
    });

    it('reports a server error without throwing', async () => {
        await expect(
            fetchBaselineDocument('desktop', 'develop', respondWith(500, '')),
        ).resolves.toMatchObject({ status: 'unavailable', reason: 'HTTP 500' });
    });

    it('reports malformed json without throwing', async () => {
        await expect(
            fetchBaselineDocument('desktop', 'develop', respondWith(200, 'not json')),
        ).resolves.toMatchObject({ status: 'unavailable' });
    });

    it('reports a document of the wrong shape without throwing', async () => {
        await expect(
            fetchBaselineDocument('desktop', 'develop', respondWith(200, '{"nope":1}')),
        ).resolves.toMatchObject({ status: 'unavailable', reason: 'malformed baseline document' });
    });

    it('reports a rejected request without throwing', async () => {
        await expect(
            fetchBaselineDocument('desktop', 'develop', () =>
                Promise.reject(new Error('timed out')),
            ),
        ).resolves.toMatchObject({ status: 'unavailable', reason: 'timed out' });
    });
});

describe('mergeStoredBaseline', () => {
    const committed = {
        home: {
            'browser:totalBlockingTimeMs': 500,
            'browser:interactionDurationMs': 1100,
            'browser:longTaskCount': 40,
        },
        send: { 'browser:totalBlockingTimeMs': 600 },
    };

    it('keeps the committed numbers when nothing is served', () => {
        expect(mergeStoredBaseline(committed, null)).toEqual(committed);
    });

    it('lets the served numbers win per metric and keeps the rest', () => {
        expect(mergeStoredBaseline(committed, document)).toEqual({
            home: {
                'browser:totalBlockingTimeMs': 380,
                'browser:interactionDurationMs': 900,
                'browser:longTaskCount': 40,
            },
            send: { 'browser:totalBlockingTimeMs': 600 },
        });
    });

    it('adds a measurement only the served baseline knows', () => {
        expect(
            mergeStoredBaseline(committed, {
                ...document,
                measurements: { receive: { 'browser:totalBlockingTimeMs': 300 } },
            }),
        ).toMatchObject({ receive: { 'browser:totalBlockingTimeMs': 300 } });
    });
});
