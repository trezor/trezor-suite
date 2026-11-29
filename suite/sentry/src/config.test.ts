import {
    type Breadcrumb,
    Client,
    type ClientOptions,
    type Envelope,
    type ErrorEvent,
    type SpanJSON,
    captureException,
    createTransport,
    getCurrentScope,
    getIsolationScope,
    parseEnvelope,
    resolvedSyncPromise,
    setCurrentClient,
    startInactiveSpan,
    startSpan,
} from '@sentry/core';

import { COINJOIN_NETWORK_TAG, COINJOIN_REPORT_TAG } from '@suite-common/sentry';

import {
    SENTRY_BROWSER_CONFIG,
    SENTRY_CONFIG,
    SENTRY_E2E_CONFIG,
    addVersionToSpan,
    beforeBreadcrumb,
    redactCoinjoinData,
    redactEventUrlParams,
    redactUserPath,
} from './config';

describe('redactUserPath', () => {
    it('returns null for null event', () => {
        expect(redactUserPath(null)).toBeNull();
    });

    it('redacts user path in all places of the event', () => {
        const event: ErrorEvent = {
            type: undefined,
            message: 'Error in /Users/satoshi/file.txt',
            exception: { values: [{ value: 'C:\\Users\\satoshi\\file.txt' }] },
            breadcrumbs: [{ message: '/Users/satoshi/other.txt' }],
            extra: { arguments: ['/Users/satoshi/arg.txt'] },
        };

        expect(redactUserPath(event)).toEqual({
            type: undefined,
            message: 'Error in /Users/[*]/file.txt',
            exception: { values: [{ value: 'C:\\Users\\[*]\\file.txt' }] },
            breadcrumbs: [{ message: '/Users/[*]/other.txt' }],
            extra: { arguments: ['/Users/[*]/arg.txt'] },
        });
    });
});

describe('redactCoinjoinData', () => {
    it('returns null for null event', () => {
        expect(redactCoinjoinData(null)).toBeNull();
    });

    it('strips all but necessary data from coinjoin event', () => {
        const event: ErrorEvent = {
            type: undefined,
            message: 'Coinjoin error',
            release: '1.0.0',
            level: 'error',
            tags: { [COINJOIN_REPORT_TAG]: true, [COINJOIN_NETWORK_TAG]: 'btc' },
            extra: { secret: 'data' },
            breadcrumbs: [{ message: 'breadcrumb' }],
        };

        expect(redactCoinjoinData(event)).toEqual({
            type: undefined,
            message: 'Coinjoin error',
            release: '1.0.0',
            level: 'error',
            tags: { coinjoinReport: true, coinjoinNetworkTag: 'btc' },
        });
    });

    it('returns non-coinjoin event unchanged', () => {
        const event: ErrorEvent = {
            type: undefined,
            message: 'Other error',
            tags: { other: 'tag' },
            extra: { some: 'data' },
        };

        expect(redactCoinjoinData(event)).toBe(event);
    });
});

describe('redactEventUrlParams', () => {
    it('returns null for null event', () => {
        expect(redactEventUrlParams(null)).toBeNull();
    });

    it('replaces the query and hash of URLs in the request, tags and electron context', () => {
        const event: ErrorEvent = {
            type: undefined,
            request: { url: 'https://suite.trezor.io/web/?uri=bitcoin:bc1qaddress?amount=0.5' },
            tags: {
                routerURL: '/coinmarket-redirect#offers/btc/normal/0/qc/CZ/usd/0.5/btc/card',
                version: '26.11.0',
                isTor: false,
            },
            contexts: { electron: { crashed_url: 'app:///index.html#/accounts' } },
        };

        expect(redactEventUrlParams(event)).toEqual({
            type: undefined,
            request: { url: 'https://suite.trezor.io/web/?redacted' },
            tags: {
                routerURL: '/coinmarket-redirect#redacted',
                version: '26.11.0',
                isTor: false,
            },
            contexts: { electron: { crashed_url: 'app:///index.html#redacted' } },
        });
    });

    it('keeps URLs without a query or hash', () => {
        const event: ErrorEvent = {
            type: undefined,
            request: { url: 'https://suite.trezor.io/web/settings' },
            tags: { routerURL: '/settings' },
        };

        expect(redactEventUrlParams(event)).toEqual({
            type: undefined,
            request: { url: 'https://suite.trezor.io/web/settings' },
            tags: { routerURL: '/settings' },
        });
    });
});

describe('beforeBreadcrumb', () => {
    it('filters out analytics requests', () => {
        const breadcrumb: Breadcrumb = {
            category: 'fetch',
            data: { url: 'https://data.trezor.io/suite/log/web/stable.log?c_type=x' },
        };

        expect(beforeBreadcrumb?.(breadcrumb)).toBeNull();
    });

    it('filters out image fetches', () => {
        const breadcrumb: Breadcrumb = {
            category: 'xhr',
            data: { url: 'http://localhost:8000/assets/images/image.png' },
        };

        expect(beforeBreadcrumb?.(breadcrumb)).toBeNull();
    });

    it('filters out console breadcrumbs', () => {
        const breadcrumb: Breadcrumb = { category: 'console', message: 'log message' };

        expect(beforeBreadcrumb?.(breadcrumb)).toBeNull();
    });

    it('replaces the hash of navigation and request URLs', () => {
        const breadcrumb: Breadcrumb = {
            category: 'navigation',
            data: { from: '/accounts#/btc/0/normal', to: '/coinmarket-redirect#offers/btc/0.5' },
        };

        expect(beforeBreadcrumb?.(breadcrumb)).toEqual({
            category: 'navigation',
            data: { from: '/accounts#redacted', to: '/coinmarket-redirect#redacted' },
        });
    });

    it('keeps other breadcrumbs', () => {
        const breadcrumb: Breadcrumb = {
            category: 'fetch',
            data: { url: 'https://example.com/api' },
        };

        expect(beforeBreadcrumb?.(breadcrumb)).toBe(breadcrumb);
    });
});

class TestClient extends Client<ClientOptions> {
    public constructor(options: ClientOptions) {
        super(options);
    }

    eventFromException(exception: unknown) {
        return resolvedSyncPromise({ exception: { values: [{ value: String(exception) }] } });
    }

    eventFromMessage() {
        return resolvedSyncPromise({});
    }
}

type SentPayload = {
    environment?: string;
    is_segment?: boolean;
    data?: SpanJSON['data'];
    spans?: SpanJSON[];
    contexts?: { trace?: { data?: SpanJSON['data'] } };
};

// Runs `send` against a real Sentry client and returns every envelope item it sent.
const sendWithClient = async (options: Partial<ClientOptions>, send: () => void) => {
    const envelopes: Envelope[] = [];
    const client = new TestClient({
        dsn: 'https://public@sentry.example/1',
        integrations: [],
        tracesSampleRate: 1,
        stackParser: () => [],
        transport: transportOptions =>
            createTransport(transportOptions, request => {
                envelopes.push(parseEnvelope(request.body));

                return resolvedSyncPromise({});
            }),
        ...options,
    });
    setCurrentClient(client);
    client.init();

    send();
    await client.flush(1000);

    return envelopes.flatMap(([, items]) =>
        items.map(([header, payload]) => ({ type: header.type, payload: payload as SentPayload })),
    );
};

describe('addVersionToSpan', () => {
    const { version } = SENTRY_CONFIG.initialScope.tags;

    const getSpan = (overrides: Partial<SpanJSON> = {}): SpanJSON => ({
        data: { release: '26.12.0.web.abc', transaction: '/suite-web/develop/web/earn' },
        op: 'ui.interaction.click',
        span_id: 'b1f9e1a8c0e13e64',
        start_timestamp: 1795614738.9,
        trace_id: 'e4e5b40f3a1545738b50576406c82a14',
        ...overrides,
    });

    afterEach(() => {
        getCurrentScope().clear();
        getIsolationScope().clear();
    });

    it('is the beforeSendSpan hook of the browser config', () => {
        expect(SENTRY_BROWSER_CONFIG.beforeSendSpan).toBe(addVersionToSpan);
    });

    it.each<[string, Partial<SpanJSON>]>([
        ['a standalone segment span', { is_segment: true, segment_id: 'b1f9e1a8c0e13e64' }],
        [
            'a standalone span that started inside another span',
            { segment_id: 'a47d91ed2adc4c3b', parent_span_id: 'a47d91ed2adc4c3b' },
        ],
        ['a child span of a transaction', { op: 'measure', parent_span_id: 'a47d91ed2adc4c3b' }],
    ])('adds the version tag value to %s', (_, overrides) => {
        expect(addVersionToSpan(getSpan(overrides)).data).toEqual({
            release: '26.12.0.web.abc',
            transaction: '/suite-web/develop/web/earn',
            version,
        });
    });

    it('keeps a version the span already has', () => {
        const span = getSpan({ is_segment: true, data: { version: '26.11.2' } });

        expect(addVersionToSpan(span).data).toEqual({ version: '26.11.2' });
    });

    it('reaches the transaction, its child spans and a standalone span started inside it', async () => {
        const sent = await sendWithClient({ beforeSendSpan: addVersionToSpan }, () => {
            startSpan({ name: '/', op: 'pageload' }, () => {
                startSpan({ name: 'suite:interactive', op: 'measure' }, () => {});
                // Started like Sentry's INP span: standalone, while the pageload is still open.
                startInactiveSpan({
                    name: 'Click',
                    op: 'ui.interaction.click',
                    experimental: { standalone: true },
                }).end();
            });
        });

        const transaction = sent.find(({ type }) => type === 'transaction')?.payload;
        const standalone = sent.find(({ type }) => type === 'span')?.payload;

        expect(transaction?.contexts?.trace?.data?.version).toBe(version);
        expect(transaction?.spans?.map(span => [span.op, span.data.version])).toEqual([
            ['measure', version],
        ]);
        expect(standalone?.is_segment).toBeUndefined();
        expect(standalone?.data?.version).toBe(version);
    });
});

describe('SENTRY_E2E_CONFIG', () => {
    // Sends one error and one transaction, and returns the type and environment of each sent event.
    const sendErrorAndTransaction = async (options: Partial<ClientOptions>) => {
        const sent = await sendWithClient(options, () => {
            captureException(new Error('boom'));
            startSpan({ name: '/', op: 'pageload' }, () => {});
        });

        return sent.map(({ type, payload }) => ({ type, environment: payload.environment }));
    };

    afterEach(() => {
        getCurrentScope().clear();
        getIsolationScope().clear();
    });

    it('sends errors and transactions without it', async () => {
        const sent = await sendErrorAndTransaction({ environment: SENTRY_CONFIG.environment });

        expect(sent.map(({ type }) => type).sort()).toEqual(['event', 'transaction']);
    });

    it('drops errors but still sends transactions, under the e2e environment', async () => {
        const sent = await sendErrorAndTransaction(SENTRY_E2E_CONFIG);

        expect(sent).toEqual([{ type: 'transaction', environment: 'e2e' }]);
    });
});
