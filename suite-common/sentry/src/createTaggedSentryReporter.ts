import { captureException, captureMessage, withScope } from '@sentry/core';

type TaggedSentryReportContext = {
    tags: Record<string, string>;
};

// Takes a fixed text, never an upstream error: its message or cause may carry confidential data.
export type TaggedSentryReporter = {
    captureMessage: (message: string, context: TaggedSentryReportContext) => void;
    captureException: (message: string, context: TaggedSentryReportContext) => void;
};

export const createTaggedSentryReporter = (): TaggedSentryReporter => ({
    captureMessage: (message, context) =>
        withScope(scope => {
            scope.setTags(context.tags);
            captureMessage(message, scope);
        }),
    captureException: (message, context) =>
        withScope(scope => {
            scope.setTags(context.tags);
            captureException(new Error(message), scope);
        }),
});
