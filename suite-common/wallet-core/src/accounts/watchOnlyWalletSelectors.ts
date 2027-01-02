import {
    type DeviceRootState,
    PORTFOLIO_TRACKER_DEVICE_ID,
    PORTFOLIO_TRACKER_DEVICE_STATE,
    selectDeviceById,
    selectSelectedDevice,
} from '@suite-common/device';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { type AccountsRootState } from './accountsReducer';
import { selectAccountsByDeviceStateAndNetworkSymbol } from './accountsSelectors';
import {
    type WalletSettingsRootState,
    selectAreWatchOnlyAccountsEnabled,
} from '../settings/walletSettingsReducer';

/**
 * The watch-only wallet holds every account added by its address or public key. No Trezor is
 * behind it: it is the device that the mobile app has known as the portfolio tracker.
 */
export const selectWatchOnlyWallet = (state: DeviceRootState) =>
    selectDeviceById(state, PORTFOLIO_TRACKER_DEVICE_ID);

export const selectWatchOnlyWalletAccounts = (
    state: AccountsRootState & DeviceRootState,
    symbol: NetworkSymbol,
) => selectAccountsByDeviceStateAndNetworkSymbol(state, PORTFOLIO_TRACKER_DEVICE_STATE, symbol);

export const selectWatchOnlyWalletAccount = (
    state: AccountsRootState & DeviceRootState,
    descriptor: string,
    symbol: NetworkSymbol,
) =>
    selectWatchOnlyWalletAccounts(state, symbol).find(account => account.descriptor === descriptor);

/**
 * A wallet without a connected Trezor cannot derive another account of its own, so a watch-only
 * account is the only one that can be added there.
 */
export const selectIsWatchOnlyAccountTheOnlyOneToAdd = (
    state: DeviceRootState & WalletSettingsRootState,
) => {
    const selectedDevice = selectSelectedDevice(state);

    if (!selectedDevice) return false;
    if (selectedDevice.id === PORTFOLIO_TRACKER_DEVICE_ID) return true;

    return selectAreWatchOnlyAccountsEnabled(state) && !selectedDevice.connected;
};
