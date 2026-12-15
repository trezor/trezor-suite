import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { type DiscoveryStatus } from '@suite-common/wallet-types';
import { type DeviceUniquePath } from '@trezor/connect';

import { type DiscoveryRootState } from './discoveryTypes';

export const selectDiscoveryByDevicePath = (state: DiscoveryRootState, path?: DeviceUniquePath) =>
    path !== undefined ? state.wallet.discovery[path] : undefined;

export const selectDiscovery = (
    state: DiscoveryRootState & DeviceRootState,
    deviceKey: DeviceKey | undefined,
): DiscoveryStatus | undefined => {
    const selectedDevice = selectDeviceByKey(state, deviceKey);

    return selectDiscoveryByDevicePath(state, selectedDevice?.path);
};

export function isDiscoveryInProgress(
    discovery?: DiscoveryStatus,
): discovery is Exclude<
    DiscoveryStatus,
    { status: 'complete' } | { status: 'failed' } | { status: 'cancelled' }
> {
    if (!discovery) {
        return false;
    }

    return (
        discovery.status !== 'complete' &&
        discovery.status !== 'failed' &&
        discovery.status !== 'cancelled'
    );
}

export const selectHasRunningDiscovery = (
    state: DiscoveryRootState & DeviceRootState,
    deviceKey: DeviceKey | undefined,
): boolean => {
    const discovery = selectDiscovery(state, deviceKey);

    return isDiscoveryInProgress(discovery);
};

/**
 * The discovery of the device adds a passphrase wallet. Its passphrase steps show in the
 * add-passphrase-wallet flow, not in a device modal.
 */
export const selectIsAddingPassphraseWallet = (
    state: DiscoveryRootState & DeviceRootState,
    deviceKey: DeviceKey | undefined,
): boolean => {
    const discovery = selectDiscovery(state, deviceKey);

    return (
        isDiscoveryInProgress(discovery) &&
        discovery.useScopedCallIds === true &&
        discovery.isAddingHiddenWallet === true
    );
};

/**
 * Helper selector called from components
 */
export const selectIsDiscoveryStatusConfirmEmptyPassphrase = (
    state: DiscoveryRootState & DeviceRootState,
    path: DeviceUniquePath | undefined,
): boolean => selectDiscoveryByDevicePath(state, path)?.status === 'confirm-empty-passphrase';

export const selectIsCreatingNewPassphraseWallet = (
    state: DiscoveryRootState & DeviceRootState,
    deviceKey: DeviceKey | undefined,
): boolean => {
    const discovery = selectDiscovery(state, deviceKey);

    return discovery?.isAddingHiddenWallet === true;
};
