import { type DeviceRootState, selectSelectedDevice } from '@suite-common/device';
import { type DiscoveryStatus } from '@suite-common/wallet-types';
import { type DeviceUniquePath } from '@trezor/connect';

import { type DiscoveryRootState } from './discoveryTypes';

export const selectDiscoveryByDevicePath = (state: DiscoveryRootState, path?: DeviceUniquePath) =>
    path !== undefined ? state.wallet.discovery[path] : undefined;

export const selectDiscoveryForSelectedDevice = (
    state: DiscoveryRootState & DeviceRootState,
): DiscoveryStatus | undefined => {
    const selectedDevice = selectSelectedDevice(state);

    return selectDiscoveryByDevicePath(state, selectedDevice?.path);
};

export const selectDiscoveryStartTimestampForSelectedDevice = (
    state: DiscoveryRootState & DeviceRootState,
) => selectDiscoveryForSelectedDevice(state)?.startTimestamp;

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

export const selectHasRunningDiscovery = (state: DiscoveryRootState & DeviceRootState): boolean => {
    const discovery = selectDiscoveryForSelectedDevice(state);

    return isDiscoveryInProgress(discovery);
};

/**
 * The discovery of the selected device adds a passphrase wallet. Its passphrase steps show in
 * the add-passphrase-wallet flow, not in a device modal.
 */
export const selectIsAddingPassphraseWallet = (
    state: DiscoveryRootState & DeviceRootState,
): boolean => {
    const discovery = selectDiscoveryForSelectedDevice(state);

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
    path?: DeviceUniquePath,
): boolean => selectDiscoveryByDevicePath(state, path)?.status === 'confirm-empty-passphrase';

export const selectIsCreatingNewPassphraseWallet = (
    state: DiscoveryRootState & DeviceRootState,
): boolean => {
    const discovery = selectDiscoveryForSelectedDevice(state);

    return discovery?.isAddingHiddenWallet === true;
};
