import { type Span, defineIntegration, startInactiveSpan } from '@sentry/core';

type HoldPageloadUntilMarkOptions = { mark: string };

/**
 * Sentry ends the pageload span after 1 s without child activity, and marks recorded later never reach Sentry.
 * An open child span that ends on the given mark keeps the pageload going until then. Sentry's own timeouts
 * (15 s without a new child span, 30 s in total) still end it if the mark never comes.
 */
export const holdPageloadUntilMarkIntegration = defineIntegration(
    ({ mark }: HoldPageloadUntilMarkOptions) => ({
        name: 'HoldPageloadUntilMark',
        setup(client) {
            if (
                typeof PerformanceObserver === 'undefined' ||
                !PerformanceObserver.supportedEntryTypes?.includes('mark')
            ) {
                return;
            }

            client.on('afterStartPageLoadSpan', (pageload: Span) => {
                const hold = startInactiveSpan({
                    name: `Wait for ${mark}`,
                    op: 'suite.boot',
                    parentSpan: pageload,
                });

                const observer = new PerformanceObserver(list => {
                    const [entry] = list.getEntriesByName(mark, 'mark');
                    if (entry) {
                        // End on the mark itself: the callback runs later, once the main thread is free.
                        hold.end(performance.timeOrigin + entry.startTime);
                    }
                });
                observer.observe({ type: 'mark', buffered: true });

                // Stop watching once the mark came or Sentry ended the pageload without it.
                const unsubscribe = client.on('spanEnd', span => {
                    if (span !== hold && span !== pageload) {
                        return;
                    }
                    unsubscribe();
                    observer.disconnect();
                    hold.end();
                });
            });
        },
    }),
);
