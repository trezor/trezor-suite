import { type DeviceRootState, selectIsDeviceAuthorized } from '@suite-common/device';
import { type DiscoveryRootState, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { createWeakMapSelector } from '@trezor/redux-utils';

const createMemoizedSelector = createWeakMapSelector.withTypes<
    DeviceRootState & DiscoveryRootState
>();

export const selectIsAssetListLoading = createMemoizedSelector(
    [selectHasRunningDiscovery, selectIsDeviceAuthorized],
    (hasDiscovery, isDeviceAuthorized): boolean => hasDiscovery || !isDeviceAuthorized,
);
