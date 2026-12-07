import {
    type BrowserOptions,
    browserProfilingIntegration,
    browserTracingIntegration,
    captureConsoleIntegration,
    elementTimingIntegration,
} from '@sentry/browser';
import type {
    DynamicSamplingContext,
    Event,
    Options,
    SpanAttributeValue,
    SpanJSON,
    TransactionEvent,
} from '@sentry/core';

import { SuiteLifecycleMark } from '@suite/suite-lifecycle';
import {
    COINJOIN_NETWORK_TAG,
    COINJOIN_REPORT_TAG,
    type ChainableBeforeSend,
    redactInvalidParameterValue,
    redactSentryEvent,
} from '@suite-common/sentry';
import { isDevEnv } from '@suite-common/suite-utils';
import { isCodesignBuild } from '@trezor/env-utils';
import { redactUserPathFromString } from '@trezor/utils';

import { getAnalyticsConfirmedAndEnabled } from './consent';
import { holdPageloadUntilMarkIntegration } from './holdPageloadUntilMark';
import { ignoreErrors } from './ignoreErrors';

// Returns undefined when the event doesn't survive the JSON round trip (a cycle or a BigInt).
const redactUserPathFromEvent = <T extends Event>(
    event: T,
    redact: (text: string) => string,
): T | undefined => {
    try {
        return JSON.parse(redact(JSON.stringify(event)));
    } catch (error) {
        console.warn('Redacting user path failed', error);

        return undefined;
    }
};

/**
 * Desktop loads build/index.html from the app path (`loadIndex` in desktop-app-main). Electron's main process rewrites
 * that path to app:/// in what the renderer sends, but only while the username is still in it, so the renderer has to
 * do the same before it redacts the username.
 */
const getAppPath = () =>
    globalThis.location?.protocol === 'file:'
        ? new URL('..', globalThis.location.href).pathname
        : undefined;

const replaceAppPath = (text: string, appPath: string | undefined) =>
    appPath ? text.replaceAll(`file://${appPath}`, 'app:///').replaceAll(appPath, 'app:///') : text;

const redactSentText = (text: string, appPath: string | undefined) =>
    redactUserPathFromString(replaceAppPath(text, appPath));

/**
 * Full user path could be part of reported error in some cases and we want to actively filter username out.
 * The user path could appear on multiple places in Sentry event (event.message, event.extra.arguments,
 * exception.values[0].value, breadcrumb.message). To filter it on all possible places, Sentry event
 * is stringified first, then username is redacted in the whole string and event is parsed back.
 * The renderer's app path becomes app:/// first, so its stack frames still match the source maps.
 *
 * In case of any issue during parsing, original error is reported just with extra redactUserPathFailed tag
 * to be able to see in Sentry if there are any issues in this approach.
 *
 * This is relevant only on Desktop.
 */
export const redactUserPath: ChainableBeforeSend = event => {
    if (event === null) return null;

    const appPath = getAppPath();

    return (
        redactUserPathFromEvent(event, text => redactSentText(text, appPath)) ?? {
            ...event,
            tags: { redactUserPathFailed: true, ...event.tags },
        }
    );
};

/**
 * Suite keeps route params in the URL query and hash, and some of them are confidential
 * (e.g. trading redirects carry amounts and payment ids, the web protocol handler an address),
 * so everything from the first `?` or `#` on is replaced.
 */
const redactUrlParams = (url: string) => url.replace(/([?#]).*$/s, '$1redacted');

/**
 * Same for transactions: the name, request URL, trace data and every child span. `sdkProcessingMetadata` holds the
 * SDK's scopes, which don't serialize, so it stays out. Of it, only the trace data is sent (as the envelope header),
 * so its transaction name is redacted on its own. The request URL also loses its query and hash, as on errors.
 */
export const redactTransactionUserPath = (event: TransactionEvent): TransactionEvent | null => {
    const appPath = getAppPath();
    const { sdkProcessingMetadata, ...sentFields } = event;
    const redacted = redactUserPathFromEvent(sentFields, text => redactSentText(text, appPath));

    // Unlike an error, a transaction is only timing data, so it's dropped rather than sent unredacted.
    if (!redacted) return null;

    if (redacted.request?.url) {
        redacted.request.url = redactUrlParams(redacted.request.url);
    }

    const dsc: Partial<DynamicSamplingContext> | undefined =
        sdkProcessingMetadata?.dynamicSamplingContext;

    return {
        ...redacted,
        sdkProcessingMetadata: dsc?.transaction
            ? {
                  ...sdkProcessingMetadata,
                  dynamicSamplingContext: {
                      ...dsc,
                      transaction: redactSentText(dsc.transaction, appPath),
                  },
              }
            : sdkProcessingMetadata,
    };
};

// Sentry keeps array attributes to one type, so one string means an array of strings.
const isStringArrayAttribute = (
    value: SpanAttributeValue | undefined,
): value is Array<string | null | undefined> =>
    Array.isArray(value) && value.some(item => typeof item === 'string');

// Covers the description and every string attribute, so no attribute, not even one a future SDK adds, sends a user path.
export const redactSpanUserPath = (span: SpanJSON): SpanJSON => {
    const appPath = getAppPath();
    const redact = (text: string) => redactSentText(text, appPath);

    if (span.description) {
        span.description = redact(span.description);
    }

    const { data } = span;
    Object.entries(data).forEach(([key, value]) => {
        if (typeof value === 'string') {
            data[key] = redact(value);
        } else if (isStringArrayAttribute(value)) {
            data[key] = value.map(item => item && redact(item));
        }
    });

    return span;
};

// Leaves only what is really necessary on a coinjoin error event
export const redactCoinjoinData: ChainableBeforeSend = event => {
    if (event === null) return null;
    if (event.tags?.[COINJOIN_REPORT_TAG]) {
        return {
            type: event.type,
            message: event.message,
            release: event.release,
            level: event.level,
            tags: {
                coinjoinReport: true,
                coinjoinNetworkTag: event.tags?.[COINJOIN_NETWORK_TAG],
            },
        };
    }

    return event;
};

const URL_BREADCRUMB_DATA_KEYS = ['url', 'from', 'to'];

// Covers the event fields that carry a Suite URL (breadcrumbs are handled in beforeBreadcrumb).
export const redactEventUrlParams: ChainableBeforeSend = event => {
    if (event === null) return null;

    if (event.request?.url) {
        event.request.url = redactUrlParams(event.request.url);
    }

    const { tags } = event;
    if (tags) {
        Object.entries(tags).forEach(([key, value]) => {
            if (typeof value === 'string') {
                tags[key] = redactUrlParams(value);
            }
        });
    }

    const electronContext = event.contexts?.electron;
    if (typeof electronContext?.crashed_url === 'string') {
        electronContext.crashed_url = redactUrlParams(electronContext.crashed_url);
    }

    return event;
};

const beforeSend: ChainableBeforeSend = event =>
    redactSentryEvent(
        redactInvalidParameterValue(
            redactUserPath(redactEventUrlParams(redactCoinjoinData(event))),
        ),
    );

export const beforeBreadcrumb: Options['beforeBreadcrumb'] = breadcrumb => {
    const { category, data } = breadcrumb;
    // Sentry types breadcrumb.data as arbitrary data object, making the `url` typed as `any`. We expect string.
    const url: unknown = data?.url;

    // filter out analytics requests and image fetches
    const isAnalytics =
        category === 'fetch' &&
        typeof url === 'string' &&
        url.includes?.('data.trezor.io/suite/log');
    const isImageFetch =
        category === 'xhr' && typeof url === 'string' && url.includes?.('/assets/');
    const isConsole = category === 'console';

    if (isAnalytics || isImageFetch || isConsole) {
        return null;
    }

    // Strip URLs inside breadcrumb items, as the URLs may be sensitive.
    if (data) {
        URL_BREADCRUMB_DATA_KEYS.forEach(key => {
            if (typeof data[key] === 'string') {
                data[key] = redactUrlParams(data[key]);
            }
        });
    }

    return breadcrumb;
};

const VERSION = process.env.VERSION || 'undefined';

/**
 * The `version` tag from `initialScope` reaches only transactions. Their child spans (lifecycle marks and
 * measures, resources) and standalone spans (the INP `ui.interaction.*` web vitals) go without it, and an INP span
 * that starts while another span is open isn't even marked as a segment. Span data is stored as span attributes
 * under the same name as tags, so setting it on every span makes all of them match `version` filters and group-bys.
 */
export const addVersionToSpan = (span: SpanJSON): SpanJSON => {
    if (span.data.version === undefined) {
        span.data.version = VERSION;
    }

    return span;
};

export const beforeSendSpan = (span: SpanJSON): SpanJSON =>
    redactSpanUserPath(addVersionToSpan(span));

const isProd = isCodesignBuild();

// Common Sentry config for all Suite Desktop & Web envs
export const SENTRY_CONFIG = {
    dsn: 'https://6d91ca6e6a5d4de7b47989455858b5f6@o117836.ingest.sentry.io/5193825',

    beforeSend,
    enabled: !isDevEnv, // set to true to enable Sentry logging while testing locally
    maxValueLength: 500, // default 250 is not enough for some errors
    release: process.env.SENTRY_RELEASE,
    environment: isProd ? 'production' : 'develop',
    normalizeDepth: 4,
    maxBreadcrumbs: 40,
    beforeBreadcrumb,
    ignoreErrors,
    initialScope: {
        tags: {
            version: VERSION,
        },
    },
} satisfies Options;

// Applied on top for e2e runs: their own environment and no error events (`sampleRate` only samples errors).
export const SENTRY_E2E_CONFIG = {
    environment: 'e2e',
    sampleRate: 0,
} satisfies Options;

// Common Sentry config for Suite browser-based envs (i.e. Web & Electron Renderer, but not Electron Main)
export const SENTRY_BROWSER_CONFIG = {
    ...SENTRY_CONFIG,
    profileSessionSampleRate: isProd ? 0.1 : 1,
    tracesSampleRate: isProd ? 0.1 : 1,
    profileLifecycle: 'trace',
    beforeSendSpan,
    beforeSendTransaction: redactTransactionUserPath,
} satisfies BrowserOptions;

// Get Sentry integrations common for Suite browser-based envs, that should be added on top of the default ones.
export const getCommonBrowserIntegrations = () => {
    const areAnalyticsConfirmedAndEnabled = getAnalyticsConfirmedAndEnabled();

    return [
        captureConsoleIntegration({ levels: ['error'] }),
        /*
         Unless explicit analytics consent was persisted from before, don't start with tracing & profiling integrations.
         This means that after you accept analytics on your first session, tracing & profiling is still off until app is
         reloaded, but that's an acceptable cost – most important is to make sure nothing gets through rejected consent.
        */
        ...(areAnalyticsConfirmedAndEnabled
            ? [
                  browserProfilingIntegration(),
                  browserTracingIntegration(),
                  // Web boots often idle out before suite:ready and suite:interactive.
                  holdPageloadUntilMarkIntegration({ mark: SuiteLifecycleMark.Interactive }),
                  elementTimingIntegration(),
              ]
            : []),
    ] satisfies BrowserOptions['integrations'];
};
