import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { isDeviceAcquired } from '@suite-common/suite-utils';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';

import { useSelector } from '#src/hooks/suite/useSelector';

// The account a route names may not exist yet: the device is still to be authorized, or the
// discovery, from its start through a passphrase prompt, is still to create the account. The
// wallet layout shows a loader then rather than the exception, and so does an earn page. With no
// connected and acquired device nothing is coming, and the earn apps show no device prerequisite
// screen, so the page tells the account is missing instead of spinning on.
export const useIsRouteAccountPending = (deviceKey: DeviceKey | undefined): boolean => {
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const isDiscoveryRunning = useSelector(state => selectHasRunningDiscovery(state, deviceKey));

    if (!device?.connected || !isDeviceAcquired(device)) return false;

    return !device.state || isDiscoveryRunning;
};
