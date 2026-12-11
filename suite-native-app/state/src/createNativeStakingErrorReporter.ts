import type { StakingErrorReporter } from '@suite-common/earn-staking-common';
import {
    captureSentryException,
    captureSentryMessage,
    withSentryScope,
} from '@suite-native/sentry';

export const createNativeStakingErrorReporter = (): StakingErrorReporter => ({
    captureMessage: (message, context) =>
        withSentryScope(scope => {
            scope.setTags(context.tags);
            captureSentryMessage(message, scope);
        }),
    captureException: (error, context) =>
        withSentryScope(scope => {
            scope.setTags(context.tags);
            captureSentryException(error, scope);
        }),
});
