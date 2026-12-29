import { Translation } from '@suite/intl';
import { isDeviceReviewOnlyTransaction } from '@suite-common/wallet-utils';
import { ConfirmOnDevicePill } from '@trezor/product-components';

import {
    useTransactionReviewContext,
    useTransactionReviewTotal,
} from '../TransactionReviewContext/useTransactionReviewContext';

export const TransactionReviewModalConfirmOnDevice = () => {
    const { device, precomposedTx, serializedTx, outputs, reviewStep, isSending, onCancel } =
        useTransactionReviewContext();
    const total = useTransactionReviewTotal();

    // A review Suite cannot break down into rows has no steps to count.
    const steps = isDeviceReviewOnlyTransaction(precomposedTx)
        ? undefined
        : outputs.length + (total ? 1 : 0);
    // The pill counts from one, and shows every step as done once the transaction is signed.
    const getActiveStep = () => {
        if (steps === undefined) return undefined;

        return serializedTx ? steps + 1 : Math.min(reviewStep + 1, steps);
    };

    return (
        <ConfirmOnDevicePill
            title={<Translation id="TR_CONFIRM_ON_TREZOR" />}
            steps={steps}
            activeStep={getActiveStep()}
            deviceModelInternal={device.features?.internal_model}
            deviceUnitColor={device.features?.unit_color}
            successText={<Translation id="TR_CONFIRMED_TX" />}
            onCancel={isSending ? undefined : onCancel}
        />
    );
};
