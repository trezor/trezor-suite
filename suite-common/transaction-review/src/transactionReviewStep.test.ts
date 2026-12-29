import { type ButtonRequest } from '@suite-common/suite-types';

import {
    getCanTransactionReviewStepBack,
    getTransactionReviewRowState,
    getTransactionReviewScreens,
    getTransactionReviewStep,
} from './transactionReviewStep';

type ButtonRequestCode = ButtonRequest['code'];

const CONFIRM_OUTPUT: ButtonRequestCode = 'ButtonRequest_ConfirmOutput';
const SIGN_TX: ButtonRequestCode = 'ButtonRequest_SignTx';

describe('getTransactionReviewStep', () => {
    it('stays on the first row until the device shows its second screen', () => {
        expect(getTransactionReviewStep([], false)).toBe(0);
        expect(getTransactionReviewStep([CONFIRM_OUTPUT], false)).toBe(0);
    });

    it('moves one row on with every later screen', () => {
        expect(getTransactionReviewStep([CONFIRM_OUTPUT, CONFIRM_OUTPUT, SIGN_TX], false)).toBe(2);
    });

    it('follows the user back from the amount to the recipient, and on again', () => {
        const backToRecipient = [CONFIRM_OUTPUT, CONFIRM_OUTPUT, CONFIRM_OUTPUT];

        expect(getTransactionReviewStep(backToRecipient, true)).toBe(0);
        expect(getTransactionReviewStep([...backToRecipient, CONFIRM_OUTPUT], true)).toBe(1);
        expect(getTransactionReviewStep([...backToRecipient, CONFIRM_OUTPUT, SIGN_TX], true)).toBe(
            2,
        );
    });

    it('moves on from a repeated output confirmation of a review that cannot step back', () => {
        expect(
            getTransactionReviewStep([CONFIRM_OUTPUT, CONFIRM_OUTPUT, CONFIRM_OUTPUT], false),
        ).toBe(2);
    });
});

describe('getTransactionReviewScreens', () => {
    it('counts the two confirmations of a decreased output as one screen', () => {
        const codes = [CONFIRM_OUTPUT, CONFIRM_OUTPUT, CONFIRM_OUTPUT, SIGN_TX];

        expect(getTransactionReviewScreens(codes, true)).toEqual([
            CONFIRM_OUTPUT,
            CONFIRM_OUTPUT,
            SIGN_TX,
        ]);
        expect(getTransactionReviewScreens(codes, false)).toEqual(codes);
    });
});

describe('getCanTransactionReviewStepBack', () => {
    const recipient = { type: 'address', value: 'recipient' } as const;

    it('follows a payment to one recipient back', () => {
        expect(
            getCanTransactionReviewStepBack({ networkType: 'bitcoin', outputs: [recipient] }),
        ).toBe(true);
    });

    it('does not follow a contract call, several recipients, OP_RETURN or stellar back', () => {
        expect(
            getCanTransactionReviewStepBack({
                networkType: 'ethereum',
                outputs: [recipient],
                transactionData: '0xa9059cbb',
            }),
        ).toBe(false);
        expect(
            getCanTransactionReviewStepBack({
                networkType: 'bitcoin',
                outputs: [recipient, recipient],
            }),
        ).toBe(false);
        expect(
            getCanTransactionReviewStepBack({
                networkType: 'bitcoin',
                outputs: [recipient, { type: 'opreturn', value: 'data' }],
            }),
        ).toBe(false);
        expect(
            getCanTransactionReviewStepBack({ networkType: 'stellar', outputs: [recipient] }),
        ).toBe(false);
    });
});

describe(getTransactionReviewRowState.name, () => {
    it('returns "confirmed" state for signed transactions', () => {
        const state = getTransactionReviewRowState({
            index: 1,
            currentStep: 0,
            hasSignedTx: true,
            lastButtonRequestCode: 'ButtonRequest_SignTx',
        });
        expect(state).toBe('confirmed');
    });

    it('returns "unconfirmed" state for unsigned transactions', () => {
        const state = getTransactionReviewRowState({
            index: 1,
            currentStep: 0,
            hasSignedTx: false,
        });
        expect(state).toBe('unconfirmed');
    });

    it('returns "active" state for the current step', () => {
        const state = getTransactionReviewRowState({
            index: 1,
            currentStep: 1,
            hasSignedTx: false,
        });
        expect(state).toBe('active');
    });

    it('returns "unconfirmed" state for steps beyond the current step', () => {
        const state = getTransactionReviewRowState({
            index: 4,
            currentStep: 2,
            hasSignedTx: false,
        });
        expect(state).toBe('unconfirmed');
    });

    it('correctly determines output states based on review step', () => {
        const outputState = getTransactionReviewRowState({
            index: 0,
            currentStep: 1,
            hasSignedTx: false,
        });
        expect(outputState).toBe('confirmed');

        const outputState2 = getTransactionReviewRowState({
            index: 1,
            currentStep: 1,
            hasSignedTx: false,
        });
        expect(outputState2).toBe('active');

        const outputState3 = getTransactionReviewRowState({
            index: 2,
            currentStep: 1,
            hasSignedTx: false,
        });
        expect(outputState3).toBe('unconfirmed');
    });
});
