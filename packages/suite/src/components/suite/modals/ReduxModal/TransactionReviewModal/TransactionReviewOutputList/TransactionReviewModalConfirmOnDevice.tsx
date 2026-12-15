import { Translation } from '@suite/intl';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { type SerializedTx } from '@suite-common/wallet-core';
import { ConfirmOnDevicePill } from '@trezor/product-components';

import { useSelector } from '#src/hooks/suite/useSelector';

interface GetActiveStepProps {
    totalSteps: number | undefined;
    serializedTx: SerializedTx | undefined;
    reviewStep: number;
}

const getActiveStep = ({ totalSteps, serializedTx, reviewStep }: GetActiveStepProps) => {
    if (totalSteps === undefined) return undefined;

    if (serializedTx) return totalSteps + 1;

    // adjust for 0-based index
    const offsetReviewStep = reviewStep + 1;

    return Math.min(offsetReviewStep, totalSteps);
};

interface TransactionReviewModalConfirmOnDeviceProps {
    deviceKey: DeviceKey | undefined;
    totalSteps: number | undefined;
    serializedTx: SerializedTx | undefined;
    isSending: boolean;
    reviewStep: number;
    onCancel: () => void;
}

export const TransactionReviewModalConfirmOnDevice = ({
    deviceKey,
    totalSteps,
    serializedTx,
    isSending,
    reviewStep,
    onCancel,
}: TransactionReviewModalConfirmOnDeviceProps) => {
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const deviceModelInternal = device?.features?.internal_model;

    return (
        <ConfirmOnDevicePill
            title={<Translation id="TR_CONFIRM_ON_TREZOR" />}
            steps={totalSteps}
            activeStep={getActiveStep({ totalSteps, serializedTx, reviewStep })}
            deviceModelInternal={deviceModelInternal}
            deviceUnitColor={device?.features?.unit_color}
            successText={<Translation id="TR_CONFIRMED_TX" />}
            onCancel={isSending ? undefined : onCancel}
        />
    );
};
