import { useSelector } from 'react-redux';

import { type DeviceRootState, selectDevicePath } from '@suite-common/device';
import { type ButtonRequest } from '@suite-common/suite-types';
import { type NetworkType } from '@suite-common/wallet-config';
import { selectSendFormButtonRequestCodes } from '@suite-common/wallet-core';
import { type FormState, type TransactionReviewOutput } from '@suite-common/wallet-types';
import { getDecreaseOutputId } from '@suite-common/wallet-utils';
import { type GeneralPrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

import {
    getCanTransactionReviewStepBack,
    getTransactionReviewScreens,
    getTransactionReviewStep,
} from './transactionReviewStep';

const NO_BUTTON_REQUEST_CODES: readonly ButtonRequest['code'][] = [];

type UseTransactionReviewProgressParams = {
    networkSymbol: NetworkSymbol | undefined;
    networkType: NetworkType | undefined;
    outputs: TransactionReviewOutput[];
    precomposedTx: GeneralPrecomposedTransactionFinal | undefined;
    precomposedForm: FormState | undefined;
};

/** How far the device has got through the review, read from the button requests of the signing. */
export const useTransactionReviewProgress = ({
    networkSymbol,
    networkType,
    outputs,
    precomposedTx,
    precomposedForm,
}: UseTransactionReviewProgressParams) => {
    const devicePath = useSelector(selectDevicePath);
    const buttonRequestCodes = useSelector((state: DeviceRootState) =>
        networkSymbol
            ? selectSendFormButtonRequestCodes(state, devicePath, networkSymbol)
            : NO_BUTTON_REQUEST_CODES,
    );

    const screens = getTransactionReviewScreens(
        buttonRequestCodes,
        typeof getDecreaseOutputId(precomposedTx, precomposedForm) === 'number',
    );
    const canStepBack =
        networkType !== undefined &&
        getCanTransactionReviewStepBack({
            networkType,
            outputs,
            transactionData: precomposedForm?.transactionData,
        });

    return {
        reviewStep: getTransactionReviewStep(screens, canStepBack),
        // The device has shown no more than its first screen. Going back to the first row later
        // does not count.
        isFirstStep: screens.length <= 1,
        lastButtonRequestCode: buttonRequestCodes.at(-1) ?? null,
    };
};
