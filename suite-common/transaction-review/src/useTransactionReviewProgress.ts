import { useSelector } from 'react-redux';

import { type DeviceRootState, selectDevicePath } from '@suite-common/device';
import { type ButtonRequest } from '@suite-common/suite-types';
import { selectSendFormButtonRequestCodes } from '@suite-common/wallet-core';

import { getTransactionReviewScreens, getTransactionReviewStep } from './transactionReviewStep';
import { type TransactionReviewSubject } from './transactionReviewSubject';

const NO_BUTTON_REQUEST_CODES: readonly ButtonRequest['code'][] = [];

/** How far the device has got through the review, read from the button requests of the signing. */
export const useTransactionReviewProgress = (subject: TransactionReviewSubject | undefined) => {
    const networkSymbol = subject?.account.symbol;
    const devicePath = useSelector(selectDevicePath);
    const buttonRequestCodes = useSelector((state: DeviceRootState) =>
        networkSymbol
            ? selectSendFormButtonRequestCodes(state, devicePath, networkSymbol)
            : NO_BUTTON_REQUEST_CODES,
    );

    const screens = getTransactionReviewScreens(buttonRequestCodes, !!subject?.hasDecreasedOutput);

    return {
        reviewStep: getTransactionReviewStep(screens, !!subject?.canStepBack),
        // The device has shown no more than its first screen. Going back to the first row later
        // does not count.
        isFirstStep: screens.length <= 1,
        lastButtonRequestCode: buttonRequestCodes.at(-1) ?? null,
    };
};
