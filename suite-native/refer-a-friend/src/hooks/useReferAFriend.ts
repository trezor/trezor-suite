import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { selectDeviceId, selectIsPortfolioTrackerDevice } from '@suite-common/device';
import {
    Feature,
    type MessageSystemRootState,
    selectIsFeatureEnabled,
} from '@suite-common/message-system';
import {
    injectFetchReferralAccount,
    injectFetchReferralProgram,
} from '@suite-common/refer-a-friend';
import { useServices } from '@trezor/dependency-injection';

export const useReferAFriend = () => {
    const { fetchReferralProgram, fetchReferralAccount } = useServices(
        injectFetchReferralProgram,
        injectFetchReferralAccount,
    );

    const isReferAFriendFeatureEnabled = useSelector((state: MessageSystemRootState) =>
        selectIsFeatureEnabled(state, Feature.referAFriend),
    );
    const isPortfolioTrackerDevice = useSelector(selectIsPortfolioTrackerDevice);
    const deviceId = useSelector(selectDeviceId);

    const isReferAFriendFeatureAvailable =
        isReferAFriendFeatureEnabled && !isPortfolioTrackerDevice;

    useEffect(() => {
        if (isReferAFriendFeatureAvailable && deviceId) {
            fetchReferralProgram();
            fetchReferralAccount({ deviceId });
        }
    }, [isReferAFriendFeatureAvailable, deviceId, fetchReferralProgram, fetchReferralAccount]);

    return {
        isReferAFriendFeatureAvailable,
    };
};
