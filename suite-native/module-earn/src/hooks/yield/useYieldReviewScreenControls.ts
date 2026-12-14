import { useCallback, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';

import { type DeviceRootState, selectDeviceKeyByStaticSessionId } from '@suite-common/device';
import { useConfirmOnTrezorController } from '@suite-native/confirm-on-trezor';
import { type StaticSessionId } from '@trezor/connect';

import { useYieldReviewAutoStart } from './useYieldReviewAutoStart';
import { type YieldReviewSigningResult } from '../../types';

type UseYieldReviewSheetAutoStartParams = {
    closeSheet: () => void;
    /** The wallet of the reviewed account (`account.deviceState`), whose device signs. */
    deviceStaticSessionId: StaticSessionId | undefined;
    hasLeftReview: () => boolean;
    isSigned: boolean;
    leaveReviewFromDeviceCancel: () => Promise<void> | void;
    revealConfirmOnTrezorSheet: () => void;
    shouldAutoStartReview: boolean;
    startReview: () => Promise<YieldReviewSigningResult>;
};

export const useYieldReviewScreenControls = () => {
    const { closeSheet, confirmOnTrezorRef, revealConfirmOnTrezorSheet } =
        useConfirmOnTrezorController();
    const hasLeftReviewRef = useRef(false);

    const markReviewLeave = useCallback(() => {
        hasLeftReviewRef.current = true;
    }, []);

    const hasLeftReview = useCallback(() => hasLeftReviewRef.current, []);

    return {
        closeSheet,
        confirmOnTrezorRef,
        hasLeftReview,
        markReviewLeave,
        revealConfirmOnTrezorSheet,
    };
};

export const useYieldReviewSheetAutoStart = ({
    closeSheet,
    deviceStaticSessionId,
    hasLeftReview,
    isSigned,
    leaveReviewFromDeviceCancel,
    revealConfirmOnTrezorSheet,
    shouldAutoStartReview,
    startReview,
}: UseYieldReviewSheetAutoStartParams) => {
    const deviceKey = useSelector((state: DeviceRootState) =>
        selectDeviceKeyByStaticSessionId(state, deviceStaticSessionId),
    );

    const handleReviewCancelled = useCallback(() => {
        if (hasLeftReview()) {
            return;
        }

        return leaveReviewFromDeviceCancel();
    }, [hasLeftReview, leaveReviewFromDeviceCancel]);

    useYieldReviewAutoStart({
        deviceKey,
        onDeviceReviewReady: revealConfirmOnTrezorSheet,
        onReviewCancelled: handleReviewCancelled,
        onReviewFailed: closeSheet,
        shouldAutoStartReview,
        startReview,
    });

    useEffect(() => {
        if (isSigned) {
            closeSheet();
        }
    }, [closeSheet, isSigned]);
};
