import {
    Client,
    type ClientOptions,
    type Integration,
    type Span,
    createTransport,
    getCurrentScope,
    getIsolationScope,
    getSpanDescendants,
    resolvedSyncPromise,
    setCurrentClient,
    spanToJSON,
    startIdleSpan,
} from '@sentry/core';

import { holdPageloadUntilMarkIntegration } from './holdPageloadUntilMark';

const MARK = 'test:interactive';
const IDLE_TIMEOUT = 50;

class TestClient extends Client<ClientOptions> {
    public constructor(options: ClientOptions) {
        super(options);
    }

    eventFromException() {
        return resolvedSyncPromise({});
    }

    eventFromMessage() {
        return resolvedSyncPromise({});
    }
}

// Sentry's timeouts run on fake timers; marks still reach the observer through the real event loop.
const wait = async (ms: number) => {
    await new Promise(resolve => setImmediate(resolve));
    await jest.advanceTimersByTimeAsync(ms);
};

// Keeps the main thread busy, like React rendering the app right after a mark.
const blockMainThread = (ms: number) => {
    const until = performance.now() + ms;
    while (performance.now() < until) {
        // Busy wait.
    }
};

// Starts a pageload the way browserTracingIntegration does, with short Sentry timeouts.
const startPageload = (
    integrations: Integration[],
    { childSpanTimeout = 15_000, tracesSampleRate = 1 } = {},
) => {
    const client = new TestClient({
        dsn: 'https://public@sentry.example/1',
        integrations,
        tracesSampleRate,
        stackParser: () => [],
        transport: options => createTransport(options, () => resolvedSyncPromise({})),
    });
    setCurrentClient(client);
    client.init();

    const pageload = startIdleSpan(
        { name: '/', op: 'pageload' },
        { idleTimeout: IDLE_TIMEOUT, childSpanTimeout },
    );
    client.emit('afterStartPageLoadSpan', pageload);

    return pageload;
};

const getEnd = (span: Span) => spanToJSON(span).timestamp;

const getHold = (pageload: Span) =>
    getSpanDescendants(pageload).find(span => spanToJSON(span).op === 'suite.boot');

describe('holdPageloadUntilMarkIntegration', () => {
    beforeEach(() => {
        jest.useFakeTimers({
            doNotFake: ['performance', 'setImmediate', 'nextTick', 'queueMicrotask'],
        });
    });

    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
        performance.clearMarks(MARK);
        getCurrentScope().clear();
        getIsolationScope().clear();
    });

    it('lets the pageload idle out without the integration', async () => {
        const pageload = startPageload([]);

        await wait(IDLE_TIMEOUT * 3);

        expect(getEnd(pageload)).toBeDefined();
    });

    it('keeps the pageload open until the mark, then lets it end on it', async () => {
        const pageload = startPageload([holdPageloadUntilMarkIntegration({ mark: MARK })]);

        await wait(IDLE_TIMEOUT * 3);
        expect(getEnd(pageload)).toBeUndefined();

        const mark = performance.mark(MARK);
        // The observer only runs after this, so a hold ended in its callback would end late.
        blockMainThread(50);
        await wait(IDLE_TIMEOUT * 3);

        const hold = getHold(pageload);
        const markTimestamp = (performance.timeOrigin + mark.startTime) / 1000;
        expect(hold && getEnd(hold)).toBeCloseTo(markTimestamp, 3);
        expect(getEnd(pageload)).toBe(hold && getEnd(hold));
    });

    it('stops watching when an unsampled pageload ends', async () => {
        const disconnect = jest.spyOn(PerformanceObserver.prototype, 'disconnect');
        const pageload = startPageload([holdPageloadUntilMarkIntegration({ mark: MARK })], {
            tracesSampleRate: 0,
        });

        await wait(IDLE_TIMEOUT * 3);

        expect(pageload.isRecording()).toBe(false);
        expect(getEnd(pageload)).toBeDefined();
        expect(disconnect).toHaveBeenCalledTimes(1);
    });

    it("still ends the pageload on Sentry's timeout when the mark never comes", async () => {
        const pageload = startPageload([holdPageloadUntilMarkIntegration({ mark: MARK })], {
            childSpanTimeout: 100,
        });

        await wait(250);

        expect(getEnd(pageload)).toBeDefined();
        expect(spanToJSON(pageload).data['sentry.idle_span_finish_reason']).toBe('heartbeatFailed');
        expect(() => performance.mark(MARK)).not.toThrow();
    });
});
