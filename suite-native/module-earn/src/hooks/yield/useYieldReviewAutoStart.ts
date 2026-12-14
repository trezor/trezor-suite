import { useCallback } from 'react';

import { type DeviceKey } from '@suite-common/suite-types';

import { type YieldReviewSigningResult } from '../../types';
import { type ReviewAutoStartControls, useAutoStartReview } from '../earn/useAutoStartReview';

type UseYieldReviewAutoStartParams = {
    /** The device that signs, whose button request marks the device review as ready. */
    deviceKey: DeviceKey | undefined;
    onDeviceReviewReady: () => void;
    onReviewCancelled: () => Promise<void> | void;
    onReviewFailed: () => void;
    shouldAutoStartReview: boolean;
    startReview: () => Promise<YieldReviewSigningResult>;
};

export const useYieldReviewAutoStart = ({
    deviceKey,
    onDeviceReviewReady,
    onReviewCancelled,
    onReviewFailed,
    shouldAutoStartReview,
    startReview,
}: UseYieldReviewAutoStartParams) => {
    const onReviewSettled = useCallback(
        async (result: YieldReviewSigningResult, { allowRestart }: ReviewAutoStartControls) => {
            if (result === 'not-ready') {
                allowRestart();

                return;
            }

            if (result === 'cancelled') {
                await onReviewCancelled();

                return;
            }

            if (result === 'failed') {
                onReviewFailed();
            }
        },
        [onReviewCancelled, onReviewFailed],
    );

    useAutoStartReview({
        deviceKey,
        shouldAutoStartReview,
        startReview,
        onDeviceReviewReady,
        onReviewSettled,
    });
};
