import { useCallback } from 'react';

import { type DeviceKey } from '@suite-common/suite-types';

import { useAutoStartReview } from './useAutoStartReview';

type UseEarnReviewAutoStartParams = {
    /** The device that signs, whose button request marks the device review as ready. */
    deviceKey: DeviceKey | undefined;
    handleSign: () => Promise<boolean>;
    isSigned: boolean;
    canStart: boolean;
    onDeviceReviewReady: () => void;
    onSignFailed: () => void;
};

export const useEarnReviewAutoStart = ({
    deviceKey,
    handleSign,
    isSigned,
    canStart,
    onDeviceReviewReady,
    onSignFailed,
}: UseEarnReviewAutoStartParams) => {
    const onReviewSettled = useCallback(
        (didSign: boolean) => {
            if (!didSign) {
                onSignFailed();
            }
        },
        [onSignFailed],
    );

    useAutoStartReview({
        deviceKey,
        shouldAutoStartReview: canStart && !isSigned,
        startReview: handleSign,
        onDeviceReviewReady,
        onReviewSettled,
    });
};
