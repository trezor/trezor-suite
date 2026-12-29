import { type ButtonRequest } from '@suite-common/suite-types';
import { type NetworkType } from '@suite-common/wallet-config';
import { type TransactionReviewOutput } from '@suite-common/wallet-types';

type ButtonRequestCode = ButtonRequest['code'];

export type TransactionReviewRowState = 'active' | 'confirmed' | 'unconfirmed';

type GetCanTransactionReviewStepBackParams = {
    networkType: NetworkType;
    outputs: TransactionReviewOutput[];
    transactionData?: string;
};

/**
 * Whether a repeated output confirmation means the user went back on the device from the amount
 * to the recipient. Only a plain payment to one recipient is followed back. A contract call's
 * single address row is the contract, whose repeated confirmation is the next screen, not a
 * return to the previous one.
 */
export const getCanTransactionReviewStepBack = ({
    networkType,
    outputs,
    transactionData,
}: GetCanTransactionReviewStepBackParams) =>
    networkType !== 'stellar' &&
    outputs.filter(({ type }) => type === 'address').length === 1 &&
    !outputs.some(({ type }) => type === 'opreturn') &&
    !transactionData;

/**
 * The button requests that each open a screen of the review, oldest first. An RBF that decreases
 * an output confirms it twice (address, then amount) on one row, so its second confirmation is
 * left out.
 */
export const getTransactionReviewScreens = (
    buttonRequestCodes: readonly ButtonRequestCode[],
    hasDecreasedOutput: boolean,
) => {
    let confirmedOutputs = 0;

    return buttonRequestCodes.filter(code => {
        if (code !== 'ButtonRequest_ConfirmOutput') return true;
        confirmedOutputs += 1;

        return !(hasDecreasedOutput && confirmedOutputs === 2);
    });
};

/**
 * The index of the review row the device is showing. Derived from the whole list of screens
 * instead of counted as they arrive, so it does not depend on when the review mounted.
 */
export const getTransactionReviewStep = (
    screens: readonly ButtonRequestCode[],
    canStepBack: boolean,
) =>
    // The first screen shows the first row, each later one moves on from it.
    screens
        .slice(1)
        .reduce(
            (step, code) =>
                canStepBack && step === 1 && code === 'ButtonRequest_ConfirmOutput'
                    ? step - 1
                    : step + 1,
            0,
        );

type GetTransactionReviewRowStateParams = {
    /** The row's position; the summary row comes after the last output. */
    index: number;
    currentStep: number;
    hasSignedTx: boolean;
    /** Passed for the summary row only, which is confirmed by the signing request itself. */
    lastButtonRequestCode?: ButtonRequestCode | null;
};

export const getTransactionReviewRowState = ({
    index,
    currentStep,
    hasSignedTx,
    lastButtonRequestCode,
}: GetTransactionReviewRowStateParams): TransactionReviewRowState => {
    if (hasSignedTx || index < currentStep) {
        if (lastButtonRequestCode !== undefined) {
            return lastButtonRequestCode === 'ButtonRequest_SignTx' || hasSignedTx
                ? 'confirmed'
                : 'unconfirmed';
        }

        return 'confirmed';
    }

    if (index === currentStep) {
        return 'active';
    }

    return 'unconfirmed';
};
