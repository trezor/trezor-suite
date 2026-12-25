import { Page } from '@playwright/test';
import { RequireExactlyOne } from 'type-fest';

import { step } from './common';
import { expect } from './testExtends/customMatchers';
import { EventPayload, ExtractByEventType, SuiteDesktopAnalyticsEventsForE2e } from './types';

type AnalyticsOptions = RequireExactlyOne<
    {
        count?: number;
        timeout?: number;
        filter: (url: URL) => boolean;
        c_types: string[];
    },
    'filter' | 'c_types'
>;

export class AnalyticsHelper {
    private static readonly ANALYTICS_HOST = 'data.trezor.io';

    constructor(private readonly page: Page) {}

    /**
     * Waits for a single analytics event.
     *
     * @param params - Key-value pairs to match against the request URL.
     * @param [timeout] - Optional timeout for the request.
     * @returns A record of all query parameters from the matched analytics request.
     * @example
     * await analyticsHelper.waitForEvent({
     *     c_types: 'staking/navigate', networkSymbol: 'eth'
     * })
     */
    @step()
    async waitForEvent(params: Record<string, string>, timeout?: number) {
        return await this.waitForNetworkRequest(
            url => Object.entries(params).every(([k, v]) => url.searchParams.get(k) === v),
            timeout,
        );
    }

    /**
     * Collects a batch of analytics requests matching specific criteria.
     *
     * @param options - Object.
     * @param [options.count=1] - Number of events to collect.
     * @param [options.timeout] - Optional timeout for a request.
     * @param [options.c_types] - List of event types (`c_type`) to match.
     * @param [options.filter] - Custom predicate: `(url: URL) => boolean`.
     * @returns A list of query parameter objects from matched requests.
     * @example
     * // Example 1:
     * const events = await analyticsHelper.collectEvents({
     *     count: 3,
     *     c_types: [
     *         'wallet-connect/paired',
     *         'wallet-connect/proposal',
     *         'wallet-connect/proposal-approved'
     *     ],
     * })
     * @example
     * // Example 2:
     * const events = await analyticsHelper.collectEvents({
     *     count: 1,
     *     filter: (url: URL) =>
     *         url.searchParams.get('c_type') === 'staking/navigate'
     *         && url.searchParams.get('networkSymbol') === 'eth',
     * })
     */
    @step()
    async collectEvents(options: AnalyticsOptions): Promise<Array<Record<string, string>>> {
        const { count = 1, timeout } = options;
        const results: Array<Record<string, string>> = [];
        let isMatch: (url: URL) => boolean;

        if (options.c_types) {
            isMatch = (url: URL) => this.isTypeMatch(url, options.c_types);
        } else {
            isMatch = options.filter;
        }

        for (let i = 0; i < count; i++) {
            const payload = await this.waitForNetworkRequest(isMatch, timeout);

            results.push(payload);
        }

        return results;
    }

    /**
     * Waits for a network request that matches the provided filter and belongs to the analytics host.
     *
     * @param isMatchingFilter - A predicate function that receives
     * the request URL and returns true if it matches the desired criteria.
     * @param [timeout] - Optional timeout for the request.
     * @returns A parsed object of the request's query parameters.
     * @private
     */
    private async waitForNetworkRequest(isMatchingFilter: (url: URL) => boolean, timeout?: number) {
        const request = await this.page.waitForRequest(
            req => {
                const url = new URL(req.url());

                if (url.hostname !== AnalyticsHelper.ANALYTICS_HOST) return false;

                return isMatchingFilter(url);
            },
            { timeout },
        );

        return Object.fromEntries(new URL(request.url()).searchParams);
    }

    /**
     * Checks if the given URL's 'c_type' parameter exists within the allowed list.
     * @param url - The URL object to inspect.
     * @param cTypes - An array of valid event types.
     * @returns True if the URL contains a matching c_type.
     * @private
     */
    private isTypeMatch(url: URL, cTypes: string[]): boolean {
        return cTypes.includes(url.searchParams.get('c_type') ?? '');
    }
}

export class AnalyticsFixture {
    private page: Page;
    private lastRequestCount = 0;
    requests: Record<string, string>[] = [];

    constructor(page: Page) {
        this.page = page;
    }

    /**
     * Finds analytics event by type. Works for both legacy events and events
     * migrated from older analytics tracking (e.g. DeviceConnect, TransportType when migrated).
     */
    findAnalyticsEventByType<T extends SuiteDesktopAnalyticsEventsForE2e>(eventType: T['type']) {
        const event = this.requests.find(req => req.c_type === eventType) as EventPayload<T>;

        if (!event) {
            throw new Error(`Event with type ${eventType} not found.`);
        }

        return event;
    }

    // @deprecated use findLatestRequestByType for migrated events, or findAnalyticsEventByType where payload is needed
    findLatestRequestByLegacyType(eventType: SuiteDesktopAnalyticsEventsForE2e['type']) {
        return [...this.requests].reverse().find(req => req.c_type === eventType);
    }

    findLatestRequestByType(eventType: string) {
        return [...this.requests].reverse().find(req => req.c_type === eventType);
    }

    /**
     * Returns every intercepted request of the given event type in the order the app sent them.
     * Pair it with `expect.poll` when the last event is reported asynchronously.
     */
    findAnalyticsEventsByType(eventType: string) {
        return this.requests.filter(req => req.c_type === eventType);
    }

    findEventPayloadsByType(eventType: string) {
        return this.findAnalyticsEventsByType(eventType).map(req =>
            Object.fromEntries(Object.entries(req).filter(([key]) => !key.startsWith('c_'))),
        );
    }

    expectNoRequestToContain(confidentialValues: string[]) {
        const normalizedValues = confidentialValues.map(value => value.toLowerCase());
        const leakingRequests = this.requests.filter(req =>
            Object.entries(req)
                .flat()
                .some(param => normalizedValues.some(value => param.toLowerCase().includes(value))),
        );

        expect(leakingRequests, 'analytics requests carrying a confidential value').toEqual([]);
    }

    /**
     * Tracks how many events of the given type were already checked, so each check expects
     * exactly one new event. Analytics requests are sent asynchronously after the UI action,
     * so the new event is polled for.
     */
    trackEvents<T extends SuiteDesktopAnalyticsEventsForE2e['type']>(eventType: T) {
        let checkedCount = 0;
        const findUncheckedEvents = () =>
            this.findAnalyticsEventsByType(eventType).slice(checkedCount);

        return {
            expectNext: async (
                expected: Partial<Record<keyof EventPayload<ExtractByEventType<T>>, unknown>>,
            ) => {
                await expect
                    .poll(() => findUncheckedEvents().length, `expected a new ${eventType} event`)
                    .toBeGreaterThanOrEqual(1);

                const uncheckedEvents = findUncheckedEvents();
                expect(uncheckedEvents, `unexpected extra ${eventType} event`).toHaveLength(1);
                expect(uncheckedEvents[0]).toMatchObject(expected);
                checkedCount += 1;
            },
        };
    }

    @step()
    async interceptAnalytics() {
        await this.page.route('**://data.trezor.io/suite/log/**', route => {
            const { searchParams } = new URL(route.request().url());
            this.requests.push(Object.fromEntries(searchParams.entries()));
            route.continue();
        });
    }

    /**
     * Records analytics requests by only listening to them, so unlike interceptAnalytics it needs
     * no page.route() and also works on desktop.
     */
    recordAnalytics() {
        this.page.on('request', request => {
            const { hostname, pathname, searchParams } = new URL(request.url());

            if (hostname === 'data.trezor.io' && pathname.startsWith('/suite/log/')) {
                this.requests.push(Object.fromEntries(searchParams.entries()));
            }
        });
    }

    @step()
    async stubFeedback() {
        await this.page.route('**://data.trezor.io/suite/feedback/**', route =>
            route.fulfill({ headers: { 'access-control-allow-origin': '*' } }),
        );
    }

    @step()
    async waitForAnalyticsRequests(expectedNewRequests = 1) {
        await expect
            .poll(
                () => this.requests.length,
                `expected ${expectedNewRequests} new analytics requests.
Last request count was ${this.lastRequestCount} so we should have total of ${this.lastRequestCount + expectedNewRequests}.
Currently intercepted: \n${JSON.stringify(this.requests, null, 2)}`,
            )
            .toBeGreaterThanOrEqual(this.lastRequestCount + expectedNewRequests);
        this.lastRequestCount = this.requests.length;
    }
}
