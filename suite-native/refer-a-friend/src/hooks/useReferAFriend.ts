import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectDeviceId,
    selectIsPortfolioTrackerDevice,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import {
    Feature,
    type MessageSystemRootState,
    selectIsFeatureEnabled,
} from '@suite-common/message-system';
import { fetchReferralAccountThunk, fetchReferralProgramThunk } from '@suite-common/refer-a-friend';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

export const useReferAFriend = () => {
    const { dispatch } = useServices(injectDispatch);

    const isReferAFriendFeatureEnabled = useSelector((state: MessageSystemRootState) =>
        selectIsFeatureEnabled(state, Feature.referAFriend),
    );
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const isPortfolioTrackerDevice = useSelector((state: DeviceRootState) =>
        selectIsPortfolioTrackerDevice(state, selectedDeviceKey),
    );
    const deviceId = useSelector((state: DeviceRootState) =>
        selectDeviceId(state, selectedDeviceKey),
    );

    const isReferAFriendFeatureAvailable =
        isReferAFriendFeatureEnabled && !isPortfolioTrackerDevice;

    useEffect(() => {
        if (isReferAFriendFeatureAvailable && deviceId) {
            dispatch(fetchReferralProgramThunk());
            dispatch(fetchReferralAccountThunk({ deviceId }));
        }
    }, [isReferAFriendFeatureAvailable, deviceId, dispatch]);

    return {
        isReferAFriendFeatureAvailable,
    };
};
