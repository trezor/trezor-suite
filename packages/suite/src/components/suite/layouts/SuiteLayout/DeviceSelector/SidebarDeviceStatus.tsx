import { type DeviceRootState, selectDeviceByKey, selectDevices } from '@suite-common/device';
import { type DeviceKey, type TrezorDevice } from '@suite-common/suite-types';
import * as deviceUtils from '@suite-common/suite-utils';
import { getDeviceInternalModel } from '@suite-common/suite-utils';

import { useSelector } from '#src/hooks/suite/useSelector';
import { useResponsiveContext } from '#src/support/suite/ResponsiveContext';

import { DeviceStatus } from './DeviceStatus';

const needsRefresh = (device?: TrezorDevice) => {
    if (!device?.connected) return false;

    const deviceStatus = deviceUtils.getStatus(device);
    const needsAcquire = [
        'unacquired',
        'used-in-other-window',
        'was-used-in-other-window',
    ].includes(deviceStatus);

    return needsAcquire;
};

type SidebarDeviceStatusProps = {
    deviceKey: DeviceKey | undefined;
    isSwitchShortcutVisible?: boolean;
};

export const SidebarDeviceStatus = ({
    deviceKey,
    isSwitchShortcutVisible = true,
}: SidebarDeviceStatusProps) => {
    const selectedDevice = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, deviceKey),
    );
    const devices = useSelector(selectDevices);
    const { isSidebarCollapsed } = useResponsiveContext();

    const deviceNeedsRefresh = needsRefresh(selectedDevice);

    const selectedDeviceModelInternal = getDeviceInternalModel(selectedDevice);

    if (!selectedDevice || !selectedDeviceModelInternal) {
        return null;
    }
    const instances = deviceUtils.getDeviceInstances(selectedDevice, devices);
    const instancesWithState = instances.filter(i => i.state?.staticSessionId);

    const isConnectionShown =
        instancesWithState.length === 0 ||
        (instancesWithState.length === 1 && selectedDevice.useEmptyPassphrase === true);

    return (
        <DeviceStatus
            deviceModel={selectedDeviceModelInternal}
            deviceNeedsRefresh={deviceNeedsRefresh}
            device={selectedDevice}
            forceConnectionInfo={isConnectionShown}
            isDeviceDetailVisible={!isSidebarCollapsed}
            isSwitchShortcutVisible={isSwitchShortcutVisible}
        />
    );
};
