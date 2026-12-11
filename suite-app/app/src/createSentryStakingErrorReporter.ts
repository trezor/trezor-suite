import { captureException, captureMessage, withScope } from '@sentry/core';

import type { StakingErrorReporter } from '@suite-common/earn-staking-common';

export const createSentryStakingErrorReporter = (): StakingErrorReporter => ({
    captureMessage: (message, context) =>
        withScope(scope => {
            scope.setTags(context.tags);
            captureMessage(message, scope);
        }),
    captureException: (error, context) =>
        withScope(scope => {
            scope.setTags(context.tags);
            captureException(error, scope);
        }),
});
