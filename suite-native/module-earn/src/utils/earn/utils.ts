import { isUserCancelledSignErrorCode } from '@suite-common/earn-stablecoin';
import { isSigningCancelled } from '@suite-common/wallet-core';

export const isUserCancelledSignError = (
    payload: { errorCode?: string; message?: string } | undefined,
) => !!payload && isSigningCancelled({ code: payload.errorCode, message: payload.message });

export type EarnReviewErrorPayload =
    { error?: string; errorCode?: string; message?: string } | undefined;

export type EarnReviewErrorReaction =
    | 'none'
    | 'popScreen'
    | 'pendingConflict'
    | 'pushFailed'
    | 'signFailed'
    | 'preparationFailed'
    | 'deviceDisconnected';

export const getEarnReviewErrorReaction = (
    payload: EarnReviewErrorPayload,
): EarnReviewErrorReaction => {
    if (payload?.error === 'sign-transaction-timeout') {
        return 'none';
    }

    if (payload?.message === 'tx-cancelled') {
        return 'none';
    }

    if (payload?.error === 'push-transaction-pending-conflict') {
        return 'pendingConflict';
    }

    if (payload?.error === 'push-transaction-failed') {
        return 'pushFailed';
    }

    const errorCode = payload?.errorCode;

    if (isUserCancelledSignErrorCode(errorCode)) {
        return 'popScreen';
    }

    return 'deviceDisconnected';
};
