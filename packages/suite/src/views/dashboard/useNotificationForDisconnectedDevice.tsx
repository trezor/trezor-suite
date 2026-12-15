import { useEffect } from 'react';

import { selectHasSeenDisconnectTooltip } from '@suite/flags';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { notificationsActions } from '@suite-common/toast-notifications';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';
import {
    selectRecentlyDisconnectedDevice,
    selectSeenDisconnectNotificationForDeviceIds,
} from '#src/selectors/suite/suiteSelectors';

import { addDeviceIdToSeenDisconnectNotification } from '../../actions/suite/suiteActions';

export const useNotificationForDisconnectedDevice = (deviceKey: DeviceKey | undefined) => {
    const { dispatch } = useServices(injectDispatch);

    const selectedDevice = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, deviceKey),
    );
    const seenDisconnectNotificationForDeviceIds = useSelector(
        selectSeenDisconnectNotificationForDeviceIds,
    );
    const recentlyDisconnectedDevice = useSelector(selectRecentlyDisconnectedDevice);
    const hasSeenDisconnectTooltip = useSelector(selectHasSeenDisconnectTooltip);

    useEffect(() => {
        const deviceId = selectedDevice?.id;

        if (deviceId) {
            const isNotificationSeenOnThisDevice =
                seenDisconnectNotificationForDeviceIds?.includes(deviceId) ?? false;

            const isNotificationVisible =
                recentlyDisconnectedDevice === deviceId &&
                !isNotificationSeenOnThisDevice &&
                hasSeenDisconnectTooltip;

            if (isNotificationVisible) {
                dispatch(notificationsActions.addToast({ type: 'auto-eject-settings' }));
                dispatch(addDeviceIdToSeenDisconnectNotification(deviceId));
            }
        }
    }, [
        dispatch,
        hasSeenDisconnectTooltip,
        recentlyDisconnectedDevice,
        seenDisconnectNotificationForDeviceIds,
        selectedDevice?.id,
    ]);
};
