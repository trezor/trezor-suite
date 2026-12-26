import { type DeviceRootState, selectDevices, selectSelectedDevice } from '@suite-common/device';
import { type NetworksRootState, selectSupportedNetworkSymbols } from '@suite-common/networks';
import { BITCOIN_ONLY_SYMBOLS } from '@suite-common/suite-constants';
import { type TrezorDevice } from '@suite-common/suite-types';
import { getStatus } from '@suite-common/suite-utils';
import { getFirmwareVersion, hasBitcoinOnlyFirmware } from '@trezor/device-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';
import { isArrayMember } from '@trezor/utils';

import {
    type WalletSettingsRootState,
    selectEnabledNetworks,
} from '../settings/walletSettingsReducer';

const createMemoizedSelector = createWeakMapSelector.withTypes<
    DeviceRootState & NetworksRootState
>();

/**
 * @deprecated This is a HACK, and it shall be refactored. See: https://github.com/trezor/trezor-suite/issues/22022
 */
export const selectSelectedFirstThpDevice = (state: DeviceRootState) => {
    // Use the last one as its more probable you want to use that one. While neither is correct,
    // I assume you will more likely be trying to pair the more recent device.

    const unacquiredThp = selectDevices(state).findLast(
        device => getStatus(device) === 'device-thp-locked',
    );

    // This works on heuristic, if there is unacquired THP device we assume we want to work with that device.
    // This is relevant during THP pairing.
    if (unacquiredThp !== undefined) {
        return unacquiredThp;
    }

    // In case there is no unacquired THP device, we still may be in a situation,
    // where we want to work with THP device. Currently, the use-case is `AutoconnectInfo` step,
    // where user works on (maybe) not-selected device, but the THP device is already acquired.
    return selectDevices(state).findLast(device => device.thp?.properties !== undefined);
};

export const selectSupportedNetworkByDevice = (
    device: TrezorDevice | undefined,
    supportedNetworks: readonly NetworkSymbol[],
) => {
    const firmwareVersion = getFirmwareVersion(device);
    const isBitcoinOnly = hasBitcoinOnlyFirmware(device);
    const result = supportedNetworks.filter(symbol => {
        // A remembered device keeps the capability map from when it was saved, which has no
        // entries for networks added since, and a missing entry reads as supported.
        if (isBitcoinOnly && !isArrayMember(symbol, BITCOIN_ONLY_SYMBOLS)) {
            return false;
        }

        const unavailableCapability = device?.unavailableCapabilities?.[symbol];
        // if device does not have fw, do not show coins which are not supported by device in any case
        if (!firmwareVersion && unavailableCapability === 'no-support') {
            return false;
        }
        // if device has fw, do not show coins which are not supported by current fw
        if (
            firmwareVersion &&
            ['no-support', 'no-capability'].includes(unavailableCapability || '')
        ) {
            return false;
        }

        return true;
    });

    return returnStableArrayIfEmpty(result);
};

export const selectDeviceSupportedNetworks = createMemoizedSelector(
    [selectSelectedDevice, selectSupportedNetworkSymbols],
    selectSupportedNetworkByDevice,
);

const filterEnabledNetworks = (
    enabledNetworks: readonly NetworkSymbol[],
    deviceNetworks: readonly NetworkSymbol[],
) => returnStableArrayIfEmpty(enabledNetworks.filter(n => deviceNetworks.includes(n)));

export const selectEnabledSupportedNetworks = createWeakMapSelector.withTypes<
    DeviceRootState & NetworksRootState & WalletSettingsRootState
>()([selectEnabledNetworks, selectDeviceSupportedNetworks], filterEnabledNetworks);

export const selectEnabledNetworksSupportedByDevice = (
    state: NetworksRootState & WalletSettingsRootState,
    device: TrezorDevice | undefined,
) =>
    filterEnabledNetworks(
        selectEnabledNetworks(state),
        selectSupportedNetworkByDevice(device, selectSupportedNetworkSymbols(state)),
    );
