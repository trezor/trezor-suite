import { useCallback } from 'react';

import { exhaustive } from '@trezor/type-utils';

import { useShowDeviceDisconnectedDuringEarnReviewAlert } from './useShowDeviceDisconnectedDuringEarnReviewAlert';
import { useShowPushTransactionFailedDuringReviewAlert } from './useShowPushTransactionFailedDuringReviewAlert';
import { type EarnReviewErrorReaction } from '../../utils/earn/utils';

// What a review screen does about a signing or a push that did not go through.
export const useEarnReviewReaction = (navigation: { pop: () => void }) => {
    const showDeviceDisconnectedAlert = useShowDeviceDisconnectedDuringEarnReviewAlert();
    const { showReviewAlert } = useShowPushTransactionFailedDuringReviewAlert();

    return useCallback(
        (reaction: EarnReviewErrorReaction) => {
            switch (reaction) {
                case 'none':
                    return;
                case 'popScreen':
                    navigation.pop();

                    return;
                case 'pendingConflict':
                case 'pushFailed':
                case 'signFailed':
                case 'preparationFailed':
                    showReviewAlert(reaction);

                    return;
                case 'deviceDisconnected':
                    showDeviceDisconnectedAlert();

                    return;
                default:
                    exhaustive(reaction);
            }
        },
        [navigation, showDeviceDisconnectedAlert, showReviewAlert],
    );
};
