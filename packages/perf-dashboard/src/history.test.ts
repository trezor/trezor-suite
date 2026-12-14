import { indexUrl, loadRows, metricsOf } from './history';

describe('indexUrl', () => {
    it('reads a branch index beside the dashboard', () => {
        expect(indexUrl({ platform: 'web', branch: 'feat/thing', pr: '' })).toBe(
            '../index/web/feat__thing/index.ndjson',
        );
    });

    it("reads a pull request's own index when one is chosen", () => {
        expect(indexUrl({ platform: 'desktop', branch: 'develop', pr: '36010' })).toBe(
            '../index/desktop/pr/36010/index.ndjson',
        );
    });
});

describe('loadRows', () => {
    const respond = (response: Partial<Response> | Error) => {
        global.fetch = jest.fn(() =>
            response instanceof Error ? Promise.reject(response) : Promise.resolve(response),
        ) as unknown as typeof fetch;
    };

    it('keeps the lines it can parse', async () => {
        respond({ ok: true, text: () => Promise.resolve('{"run":"1"}\nnot json\n{"run":"2"}\n') });

        expect(await loadRows('x')).toEqual([{ run: '1' }, { run: '2' }]);
    });

    it('reads a missing index or a failed request as no history', async () => {
        respond({ ok: false });
        expect(await loadRows('x')).toEqual([]);

        respond(new Error('offline'));
        expect(await loadRows('x')).toEqual([]);
    });
});

describe('metricsOf', () => {
    it('lists every metric any row carries, sorted', () => {
        expect(
            metricsOf([{ metrics: { 'lh:b': 1 } }, { metrics: { 'browser:a': 2 } }, {}]),
        ).toEqual(['browser:a', 'lh:b']);
    });
});
