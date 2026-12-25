import { type WrappedNativeFlowType } from '@suite-common/wallet-core';
import { type TxKeyPath } from '@suite-native/intl';

type WrappedNativeFlowMessages = {
    complete: Record<'subtitle' | 'title', TxKeyPath>;
    form: Record<
        'amountLabel' | 'failedTitle' | 'pendingTransactionTitle' | 'submitButton' | 'title',
        TxKeyPath
    >;
    review: Record<'submitButton' | 'title', TxKeyPath>;
    stepFooter: Record<'skipButton' | 'submitButton', TxKeyPath>;
};

export const wrappedNativeFlowMessages = {
    wrap: {
        complete: {
            subtitle: 'earn.wrapNativeToken.complete.subtitle',
            title: 'earn.wrapNativeToken.complete.title',
        },
        form: {
            amountLabel: 'earn.wrapNativeToken.amountToWrap',
            failedTitle: 'earn.wrapNativeToken.complete.failedTitle',
            pendingTransactionTitle: 'earn.wrapNativeToken.pendingTransactionTitle',
            submitButton: 'earn.wrapNativeToken.submitButton',
            title: 'earn.wrapNativeToken.title',
        },
        review: {
            submitButton: 'earn.wrapNativeToken.review.submitButton',
            title: 'earn.wrapNativeToken.review.title',
        },
        stepFooter: {
            skipButton: 'earn.yieldDepositFlowScreen.wrapSkipButton',
            submitButton: 'earn.yieldDepositFlowScreen.wrapSubmitButton',
        },
    },
    unwrap: {
        complete: {
            subtitle: 'earn.unwrapNativeToken.complete.subtitle',
            title: 'earn.unwrapNativeToken.complete.title',
        },
        form: {
            amountLabel: 'earn.unwrapNativeToken.amountToUnwrap',
            failedTitle: 'earn.unwrapNativeToken.complete.failedTitle',
            pendingTransactionTitle: 'earn.unwrapNativeToken.pendingTransactionTitle',
            submitButton: 'earn.unwrapNativeToken.submitButton',
            title: 'earn.unwrapNativeToken.title',
        },
        review: {
            submitButton: 'earn.unwrapNativeToken.review.submitButton',
            title: 'earn.unwrapNativeToken.review.title',
        },
        stepFooter: {
            skipButton: 'earn.yieldWithdrawFlowScreen.unwrapSkipButton',
            submitButton: 'earn.yieldWithdrawFlowScreen.unwrapSubmitButton',
        },
    },
} as const satisfies Record<WrappedNativeFlowType, WrappedNativeFlowMessages>;
