import {
    type Breadcrumb,
    Client,
    type ClientOptions,
    type Envelope,
    type ErrorEvent,
    type SpanJSON,
    type TransactionEvent,
    captureException,
    createTransport,
    getClient,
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
    beforeSendSpan,
    redactCoinjoinData,
    redactEventUrlParams,
    redactSpanUserPath,
    redactTransactionUserPath,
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
    transaction?: string;
    request?: { url?: string };
    data?: SpanJSON['data'];
    spans?: SpanJSON[];
    contexts?: { trace?: { data?: SpanJSON['data'] } };
};

// Runs `send` against a real Sentry client and returns every envelope it sent.
const sendEnvelopesWithClient = async (options: Partial<ClientOptions>, send: () => void) => {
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

    return envelopes;
};

const getEnvelopeItems = (envelopes: Envelope[]) =>
    envelopes.flatMap(([, items]) =>
        items.map(([header, payload]) => ({ type: header.type, payload: payload as SentPayload })),
    );

// Same, but returns every envelope item it sent.
const sendWithClient = async (options: Partial<ClientOptions>, send: () => void) =>
    getEnvelopeItems(await sendEnvelopesWithClient(options, send));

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

    it('runs in the beforeSendSpan hook of the browser config', () => {
        expect(SENTRY_BROWSER_CONFIG.beforeSendSpan).toBe(beforeSendSpan);
        expect(beforeSendSpan(getSpan()).data.version).toBe(version);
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

// Where a per-user Windows install and a Linux build in the home directory keep the app.
const WINDOWS_APP_PATH =
    '/C:/Users/Satoshi%20Nakamoto/AppData/Local/Programs/Trezor%20Suite/resources/app.asar/';
const LINUX_APP_PATH = '/home/satoshi/Trezor-Suite/resources/app.asar/';

// Desktop loads build/index.html from the app path, so its location is a file: URL.
const setLocation = (href?: string) => {
    if (href) {
        Object.defineProperty(globalThis, 'location', { value: new URL(href), configurable: true });
    } else {
        Reflect.deleteProperty(globalThis, 'location');
    }
};

describe('redactUserPath on desktop', () => {
    afterEach(() => setLocation());

    it.each([WINDOWS_APP_PATH, LINUX_APP_PATH])(
        'rewrites the renderer app path %s to app:/// in stack frames before it redacts the rest',
        appPath => {
            setLocation(`file://${appPath}build/index.html`);
            const event: ErrorEvent = {
                type: undefined,
                message: 'Error in /home/satoshi/file.txt',
                exception: {
                    values: [
                        {
                            stacktrace: {
                                frames: [{ filename: `file://${appPath}build/static/js/main.js` }],
                            },
                        },
                    ],
                },
            };

            expect(redactUserPath(event)).toEqual({
                type: undefined,
                message: 'Error in /home/[*]/file.txt',
                exception: {
                    values: [
                        {
                            stacktrace: {
                                frames: [{ filename: 'app:///build/static/js/main.js' }],
                            },
                        },
                    ],
                },
            });
        },
    );

    it('sends an event that fails the JSON round trip with a tag', () => {
        const event: ErrorEvent = { type: undefined, extra: { count: BigInt(1) } };

        expect(redactUserPath(event)?.tags).toEqual({ redactUserPathFailed: true });
    });
});

describe('redactSpanUserPath', () => {
    afterEach(() => setLocation());

    it('redacts the description and every string attribute', () => {
        const span: SpanJSON = {
            data: {
                transaction: '/C:/Users/Satoshi%20Nakamoto/AppData/Local/index.html',
                'url.full': 'file:///home/satoshi/Trezor/index.html',
                'lcp.url': 'file:///Users/satoshi/Library/image.png',
                'sentry.segment.name': '/home/satoshi/Trezor/index.html',
                'test.paths': ['/home/satoshi/a.js', null, '/Users/satoshi/b.js'],
                'sentry.exclusive_time': 120,
                'sentry.source': 'url',
                ok: true,
            },
            description: 'C:\\Users\\satoshi\\AppData\\main.js',
            op: 'ui.interaction.click',
            span_id: 'b1f9e1a8c0e13e64',
            start_timestamp: 1795614738.9,
            trace_id: 'e4e5b40f3a1545738b50576406c82a14',
        };

        expect(redactSpanUserPath(span)).toEqual({
            ...span,
            data: {
                transaction: '/C:/Users/[*]/AppData/Local/index.html',
                'url.full': 'file:///home/[*]/Trezor/index.html',
                'lcp.url': 'file:///Users/[*]/Library/image.png',
                'sentry.segment.name': '/home/[*]/Trezor/index.html',
                'test.paths': ['/home/[*]/a.js', null, '/Users/[*]/b.js'],
                'sentry.exclusive_time': 120,
                'sentry.source': 'url',
                ok: true,
            },
            description: 'C:\\Users\\[*]\\AppData\\main.js',
        });
    });

    it('keeps a span without a user path unchanged', () => {
        const span: SpanJSON = {
            data: { transaction: 'app:///index.html', version: '26.12.0' },
            description: 'app:///static/js/main.js',
            span_id: 'b1f9e1a8c0e13e64',
            start_timestamp: 1795614738.9,
            trace_id: 'e4e5b40f3a1545738b50576406c82a14',
        };

        expect(redactSpanUserPath(structuredClone(span))).toEqual(span);
    });

    it('rewrites the desktop app path to app:/// before it redacts the rest', () => {
        setLocation(`file://${WINDOWS_APP_PATH}build/index.html`);
        const span: SpanJSON = {
            data: {
                transaction: `${WINDOWS_APP_PATH}build/index.html`,
                'url.full': `file://${WINDOWS_APP_PATH}build/index.html`,
                'test.download': 'file:///C:/Users/Satoshi%20Nakamoto/Downloads/file.txt',
            },
            description: `file://${WINDOWS_APP_PATH}build/static/js/main.js`,
            span_id: 'b1f9e1a8c0e13e64',
            start_timestamp: 1795614738.9,
            trace_id: 'e4e5b40f3a1545738b50576406c82a14',
        };

        expect(redactSpanUserPath(span)).toMatchObject({
            data: {
                transaction: 'app:///build/index.html',
                'url.full': 'app:///build/index.html',
                'test.download': 'file:///C:/Users/[*]/Downloads/file.txt',
            },
            description: 'app:///build/static/js/main.js',
        });
    });
});

describe('redactTransactionUserPath', () => {
    it('redacts the name, request URL, trace data and child spans, and keeps the SDK metadata', () => {
        const sdkProcessingMetadata = { capturedSpanScope: getCurrentScope() };
        const event: TransactionEvent = {
            type: 'transaction',
            transaction: '/home/satoshi/Trezor/index.html',
            request: { url: 'file:///home/satoshi/Trezor/index.html' },
            contexts: {
                trace: {
                    span_id: 'a47d91ed2adc4c3b',
                    trace_id: 'e4e5b40f3a1545738b50576406c82a14',
                    data: { 'url.full': 'file:///home/satoshi/Trezor/index.html' },
                },
            },
            spans: [
                {
                    data: { 'url.full': 'file:///C:/Users/satoshi/AppData/main.js' },
                    description: 'file:///C:/Users/satoshi/AppData/main.js',
                    span_id: 'b1f9e1a8c0e13e64',
                    start_timestamp: 1795614738.9,
                    trace_id: 'e4e5b40f3a1545738b50576406c82a14',
                },
            ],
            sdkProcessingMetadata,
        };

        const redacted = redactTransactionUserPath(event);

        expect(redacted).toMatchObject({
            transaction: '/home/[*]/Trezor/index.html',
            request: { url: 'file:///home/[*]/Trezor/index.html' },
            contexts: { trace: { data: { 'url.full': 'file:///home/[*]/Trezor/index.html' } } },
            spans: [
                {
                    data: { 'url.full': 'file:///C:/Users/[*]/AppData/main.js' },
                    description: 'file:///C:/Users/[*]/AppData/main.js',
                },
            ],
        });
        expect(redacted?.sdkProcessingMetadata).toBe(sdkProcessingMetadata);
    });

    it('replaces the query and hash of the request URL', () => {
        const event: TransactionEvent = {
            type: 'transaction',
            transaction: '/connect-popup/',
            request: {
                url: 'https://suite.trezor.io/web/connect-popup/?method=x#extension-id=abc',
            },
        };

        expect(redactTransactionUserPath(event)?.request?.url).toBe(
            'https://suite.trezor.io/web/connect-popup/?redacted',
        );
    });

    it('drops a transaction that fails the JSON round trip', () => {
        const event: TransactionEvent = {
            type: 'transaction',
            transaction: '/',
            extra: { count: BigInt(1) },
            spans: [
                {
                    data: {},
                    description: 'file:///home/satoshi/Trezor/main.js',
                    span_id: 'b1f9e1a8c0e13e64',
                    start_timestamp: 1795614738.9,
                    trace_id: 'e4e5b40f3a1545738b50576406c82a14',
                },
            ],
        };

        expect(redactTransactionUserPath(event)).toBeNull();
    });

    it('redacts the transaction name in the trace data sent as the envelope header', () => {
        const dynamicSamplingContext = {
            trace_id: 'e4e5b40f3a1545738b50576406c82a14',
            public_key: 'public',
            transaction: '/home/satoshi/Trezor/index.html',
        };
        const event: TransactionEvent = {
            type: 'transaction',
            transaction: 'boot',
            sdkProcessingMetadata: { dynamicSamplingContext },
        };

        expect(redactTransactionUserPath(event)?.sdkProcessingMetadata).toEqual({
            dynamicSamplingContext: {
                ...dynamicSamplingContext,
                transaction: '/home/[*]/Trezor/index.html',
            },
        });
        // The SDK reuses that object for other envelopes of the trace.
        expect(dynamicSamplingContext.transaction).toBe('/home/satoshi/Trezor/index.html');
    });

    it('is the beforeSendTransaction hook of the browser config', () => {
        expect(SENTRY_BROWSER_CONFIG.beforeSendTransaction).toBe(redactTransactionUserPath);
    });
});

describe('user path redaction of spans and transactions sent by the browser config', () => {
    const { version } = SENTRY_CONFIG.initialScope.tags;
    const WINDOWS_PAGE = `${WINDOWS_APP_PATH}build/index.html`;
    const LINUX_PAGE = `${LINUX_APP_PATH}build/index.html`;
    const HOOKS = {
        beforeSendSpan: SENTRY_BROWSER_CONFIG.beforeSendSpan,
        beforeSendTransaction: SENTRY_BROWSER_CONFIG.beforeSendTransaction,
    };

    // Sends a pageload with a script resource and a standalone span, named after `page` the way desktop names them.
    const sendPageload = (page: string) => {
        // Like httpContextIntegration, which sets the page URL as the request URL.
        getClient()?.addEventProcessor(event => ({ ...event, request: { url: `file://${page}` } }));
        startSpan({ name: page, op: 'pageload', attributes: { 'sentry.source': 'url' } }, () => {
            startSpan(
                {
                    name: `file://${page.replace('index.html', 'main.js')}`,
                    op: 'resource.script',
                    attributes: { 'url.full': `file://${page}` },
                },
                () => {},
            );
            // A standalone span that carries the pageload name as its transaction.
            startInactiveSpan({
                name: 'body > button',
                op: 'ui.interaction.click',
                attributes: {
                    transaction: page,
                    'url.full': `file://${page}`,
                    'sentry.segment.name': page,
                },
                experimental: { standalone: true },
            }).end();
        });
    };

    const getSent = (envelopes: Envelope[]) => {
        const items = getEnvelopeItems(envelopes);

        return {
            transaction: items.find(({ type }) => type === 'transaction')?.payload,
            standaloneSpan: items.find(({ type }) => type === 'span')?.payload,
        };
    };

    afterEach(() => {
        setLocation();
        getCurrentScope().clear();
        getIsolationScope().clear();
    });

    it.each([WINDOWS_PAGE, LINUX_PAGE])(
        'sends no username from %s in a transaction or a standalone span',
        async page => {
            const envelopes = await sendEnvelopesWithClient(HOOKS, () => sendPageload(page));
            const { transaction, standaloneSpan } = getSent(envelopes);
            const redactedPage = page.replace(/(Users|home)\/[^/]+/, '$1/[*]');

            expect(JSON.stringify(envelopes)).not.toMatch(/satoshi/i);
            expect(transaction?.transaction).toBe(redactedPage);
            expect(transaction?.request?.url).toBe(`file://${redactedPage}`);
            expect(transaction?.contexts?.trace?.data?.version).toBe(version);
            expect(transaction?.spans?.map(span => span.data['url.full'])).toEqual([
                `file://${redactedPage}`,
            ]);
            expect(standaloneSpan?.data).toMatchObject({
                transaction: redactedPage,
                'url.full': `file://${redactedPage}`,
                'sentry.segment.name': redactedPage,
                version,
            });
        },
    );

    it.each([WINDOWS_PAGE, LINUX_PAGE])(
        'sends %s as app:/// when the app runs from there, like Electron main does',
        async page => {
            setLocation(`file://${page}`);
            const envelopes = await sendEnvelopesWithClient(HOOKS, () => sendPageload(page));
            const { transaction, standaloneSpan } = getSent(envelopes);
            const appPage = 'app:///build/index.html';

            expect(JSON.stringify(envelopes)).not.toMatch(/satoshi/i);
            expect(transaction).toMatchObject({ transaction: appPage, request: { url: appPage } });
            expect(transaction?.contexts?.trace?.data?.version).toBe(version);
            expect(
                transaction?.spans?.map(span => [span.description, span.data['url.full']]),
            ).toEqual([['app:///build/main.js', appPage]]);
            expect(standaloneSpan?.data).toMatchObject({
                transaction: appPage,
                'url.full': appPage,
                'sentry.segment.name': appPage,
                version,
            });
        },
    );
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
