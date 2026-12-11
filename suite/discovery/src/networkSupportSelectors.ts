import { type DebugRootState, selectIsDebugModeActive } from '@suite/debug';
import {
    type SuiteSettingsRootState,
    selectHasExperimentalFeature,
    selectIsTestnetNetworksEnabled,
} from '@suite/settings';
import { type DeviceRootState, selectSelectedDeviceKey } from '@suite-common/device';
import { type NetworksRootState } from '@suite-common/networks';
import { type Network, partitionNetworksBySupport } from '@suite-common/wallet-config';
import { selectDeviceSupportedNetworks } from '@suite-common/wallet-core';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createWeakMapSelector } from '@trezor/redux-utils';

export type NetworkSupportRootState = DebugRootState &
    SuiteSettingsRootState &
    DeviceRootState &
    NetworksRootState;

const createMemoizedSelector = createWeakMapSelector.withTypes<NetworkSupportRootState>();

const selectHasExperimentalNetworks = selectHasExperimentalFeature('experimental-networks');

export const selectNetworksBySupport = createMemoizedSelector(
    [
        (state: DeviceRootState & NetworksRootState) =>
            selectDeviceSupportedNetworks(state, selectSelectedDeviceKey(state)),
        selectIsDebugModeActive,
        selectHasExperimentalNetworks,
        selectIsTestnetNetworksEnabled,
    ],
    (deviceSupportedNetworks, debug, useExperimentalNetworks, useTestnetNetworks) =>
        partitionNetworksBySupport({
            deviceSupportedNetworks,
            debug,
            useExperimentalNetworks,
            useTestnetNetworks,
        }),
);

export const selectIsNetworkSupported = (
    state: NetworkSupportRootState,
    networkSymbol: NetworkSymbol,
) => {
    const { supportedMainnets, supportedTestnets } = selectNetworksBySupport(state);

    const isMatchingNetwork = (network: Network) => network.symbol === networkSymbol;

    return supportedMainnets.some(isMatchingNetwork) || supportedTestnets.some(isMatchingNetwork);
};
