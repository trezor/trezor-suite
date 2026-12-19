import {
    type Scope,
    type SeverityLevel,
    captureException,
    captureMessage,
    withScope,
} from '@sentry/core';

type TaggedSentryReportContext = {
    tags: Record<string, string>;
    level?: SeverityLevel;
};

const applyContext = (scope: Scope, { tags, level }: TaggedSentryReportContext) => {
    scope.setTags(tags);

    if (level !== undefined) {
        scope.setLevel(level);
    }
};

// Takes a fixed text, never an upstream error: its message or cause may carry confidential data.
export type TaggedSentryReporter = {
    captureMessage: (message: string, context: TaggedSentryReportContext) => void;
    captureException: (message: string, context: TaggedSentryReportContext) => void;
};

export const createTaggedSentryReporter = (): TaggedSentryReporter => ({
    captureMessage: (message, context) =>
        withScope(scope => {
            applyContext(scope, context);
            captureMessage(message, scope);
        }),
    captureException: (message, context) =>
        withScope(scope => {
            applyContext(scope, context);
            captureException(new Error(message), scope);
        }),
});
