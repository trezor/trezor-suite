import { useCallback, useEffect } from 'react';

import { useConfirmOnTrezorController } from '@suite-native/confirm-on-trezor';

import { type YieldReviewSigningResult } from '../../types';
import { type ReviewAutoStartControls, useAutoStartReview } from '../earn/useAutoStartReview';

type UseYieldReviewScreenControlsParams = {
    isSigned: boolean;
    leaveReviewFromDeviceCancel: () => void;
    shouldAutoStartReview: boolean;
    startReview: () => Promise<YieldReviewSigningResult>;
};

export const useYieldReviewScreenControls = ({
    isSigned,
    leaveReviewFromDeviceCancel,
    shouldAutoStartReview,
    startReview,
}: UseYieldReviewScreenControlsParams) => {
    const controller = useConfirmOnTrezorController();
    const { closeSheet, revealConfirmOnTrezorSheet } = controller;

    const onReviewSettled = useCallback(
        (result: YieldReviewSigningResult, { allowRestart }: ReviewAutoStartControls) => {
            if (result === 'not-ready') allowRestart();
            if (result === 'cancelled') leaveReviewFromDeviceCancel();
            if (result === 'failed') closeSheet();
        },
        [closeSheet, leaveReviewFromDeviceCancel],
    );

    useAutoStartReview({
        onDeviceReviewReady: revealConfirmOnTrezorSheet,
        onReviewSettled,
        shouldAutoStartReview,
        startReview,
    });

    useEffect(() => {
        if (isSigned) closeSheet();
    }, [closeSheet, isSigned]);

    return controller;
};
