import { isUserCancelledSignErrorCode } from '@suite-common/earn-stablecoin';
import { isSigningCancelled } from '@suite-common/wallet-core';
import { type FormState } from '@suite-common/wallet-types';

export const buildEarnComposeFormState = (
    contractAddress: string,
    amount: string,
    calldata: string,
): FormState => ({
    outputs: [
        {
            address: contractAddress,
            amount,
            type: 'payment',
            token: null,
            fiat: '',
            currency: { label: '', value: '' },
        },
    ],
    options: ['transactionData'],
    transactionData: calldata,
    isCoinControlEnabled: false,
    hasCoinControlBeenOpened: false,
    selectedUtxos: [],
    selectedFee: 'normal',
    feePerUnit: '',
    feeLimit: '',
});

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
    | 'deviceMismatch'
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

    if (payload?.error === 'device-mismatch') {
        return 'deviceMismatch';
    }

    if (payload?.error === 'push-transaction-pending-conflict') {
        return 'pendingConflict';
    }

    if (payload?.error === 'push-transaction-failed') {
        return 'pushFailed';
    }

    if (payload?.error === 'stake-live-state-invalid') {
        return 'signFailed';
    }

    if (payload?.error === 'stake-preparation-failed') {
        return 'preparationFailed';
    }

    const errorCode = payload?.errorCode;

    if (isUserCancelledSignErrorCode(errorCode)) {
        return 'popScreen';
    }

    return 'deviceDisconnected';
};
