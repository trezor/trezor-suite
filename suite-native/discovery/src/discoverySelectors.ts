import { A, pipe } from '@mobily/ts-belt';

import { type DeviceRootState, selectSelectedDeviceKey } from '@suite-common/device';
import { type NetworksRootState } from '@suite-common/networks';
import { type TrezorDevice } from '@suite-common/suite-types';
import {
    type Network,
    filterNetworksByName,
    getMainnets,
    getNetwork,
    getTestnets,
    isNetworkWithTokens,
    networksCollection,
} from '@suite-common/wallet-config';
import {
    type AccountsRootState,
    type WalletSettingsRootState,
    selectDeviceSupportedNetworks,
    selectEnabledNetworks,
} from '@suite-common/wallet-core';
import { filterTestnetNetworks, sortNetworks } from '@suite-native/config';
import {
    FeatureFlag,
    type FeatureFlagsRootState,
    selectIsFeatureFlagEnabled,
} from '@suite-native/feature-flags';
import { type SettingsSliceRootState, selectAreTestnetsEnabled } from '@suite-native/settings';
import { selectNetworkSymbolsOfAccountsWithTokensAllowed } from '@suite-native/tokens';
import { getFirmwareVersion } from '@trezor/device-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';
import { arrayPartition, versionUtils } from '@trezor/utils';

export type DiscoveryRootState = DeviceRootState &
    SettingsSliceRootState &
    AccountsRootState &
    WalletSettingsRootState &
    FeatureFlagsRootState &
    NetworksRootState;

const createMemoizedSelector = createWeakMapSelector.withTypes<DiscoveryRootState>();

/**
 * Filter collection of activated networks to only include those supported by device & suite
 */
const filterUnavailableNetworks = (
    enabledNetworks: NetworkSymbol[],
    device?: TrezorDevice,
): Network[] =>
    networksCollection.filter(n => {
        const firmwareVersion = getFirmwareVersion(device);
        const internalModel = device?.features?.internal_model;

        const isSupportedInSuite =
            !n.support || // support is not defined => is supported
            !internalModel || // typescript. device undefined. => supported
            (n.support[internalModel] && // support is defined for current device
                versionUtils.isNewerOrEqual(firmwareVersion, n.support[internalModel])); // device version is newer or equal to support field in networks => supported

        return (
            enabledNetworks.includes(n.symbol) &&
            !n.isHidden &&
            !device?.unavailableCapabilities?.[n.symbol] && // exclude by network symbol (ex: xrp on T1B1)
            isSupportedInSuite
        );
    });

export const selectDiscoverySupportedNetworks = createMemoizedSelector(
    [
        (state: DeviceRootState & NetworksRootState) =>
            selectDeviceSupportedNetworks(state, selectSelectedDeviceKey(state)),
        selectAreTestnetsEnabled,
        state => selectIsFeatureFlagEnabled(state, FeatureFlag.AreDebugOnlyNetworksEnabled),
        state => selectIsFeatureFlagEnabled(state, FeatureFlag.AreExperimentalOnlyNetworksEnabled),
    ],
    (
        deviceNetworks,
        areTestnetsEnabled,
        areDebugOnlyNetworksEnabled,
        areExperimentalOnlyNetworksEnabled,
    ) =>
        pipe(
            deviceNetworks,
            networkSymbols => filterTestnetNetworks(networkSymbols, areTestnetsEnabled),
            networkSymbols =>
                networkSymbols.filter(symbol => {
                    const network = getNetwork(symbol);

                    if (network.isDebugOnlyNetwork) {
                        return areDebugOnlyNetworksEnabled;
                    }

                    if (network.isExperimentalOnlyNetwork) {
                        return areExperimentalOnlyNetworksEnabled;
                    }

                    return true;
                }),
            filterUnavailableNetworks,
            networks => sortNetworks(networks, deviceNetworks),
            returnStableArrayIfEmpty,
        ),
);

export const selectDiscoveryNetworkSymbols = createMemoizedSelector(
    [selectDiscoverySupportedNetworks, (_state, searchQuery: string = '') => searchQuery],
    (supportedNetworks, searchQuery) =>
        returnStableArrayIfEmpty(
            filterNetworksByName(supportedNetworks, searchQuery).map(n => n.symbol),
        ),
);

// this includes only networks supported by current device
export const selectDeviceEnabledDiscoveryNetworkSymbols = createMemoizedSelector(
    [selectDiscoveryNetworkSymbols, selectEnabledNetworks],
    (networkSymbols, enabledSymbols) =>
        returnStableArrayIfEmpty(networkSymbols.filter(s => enabledSymbols.includes(s))),
);

export const selectTokenDefinitionsEnabledNetworks = createMemoizedSelector(
    [selectEnabledNetworks, selectNetworkSymbolsOfAccountsWithTokensAllowed],
    (enabledNetworkSymbols, accountNetworkSymbols) =>
        returnStableArrayIfEmpty(
            pipe(
                [...enabledNetworkSymbols, ...accountNetworkSymbols],
                A.filter(s => isNetworkWithTokens(s)),
                A.uniq,
            ),
        ),
);

export const selectDiscoveryNetworkGroups = createMemoizedSelector(
    [
        (state: DeviceRootState & NetworksRootState) =>
            selectDeviceSupportedNetworks(state, selectSelectedDeviceKey(state)),
        state => selectIsFeatureFlagEnabled(state, FeatureFlag.AreDebugOnlyNetworksEnabled),
        state => selectIsFeatureFlagEnabled(state, FeatureFlag.AreExperimentalOnlyNetworksEnabled),
        selectAreTestnetsEnabled,
        (_state, searchQuery: string = '') => searchQuery,
    ],
    (
        deviceSupportedNetworks,
        areDebugOnlyNetworksEnabled,
        areExperimentalOnlyNetworksEnabled,
        areTestnetsEnabled,
        searchQuery,
    ) => {
        const mainnets = getMainnets({
            debug: areDebugOnlyNetworksEnabled,
            useExperimentalNetworks: areExperimentalOnlyNetworksEnabled,
        });
        const testnets = getTestnets({
            debug: areDebugOnlyNetworksEnabled,
            useExperimentalNetworks: areExperimentalOnlyNetworksEnabled,
            useTestnetNetworks: areTestnetsEnabled,
        });

        const isNetworkSupported = (network: Network) =>
            deviceSupportedNetworks.includes(network.symbol);
        const [supportedMainnets, unsupportedMainnets] = arrayPartition(
            filterNetworksByName(mainnets, searchQuery),
            isNetworkSupported,
        );
        const [supportedTestnets, unsupportedTestnets] = arrayPartition(
            filterNetworksByName(testnets, searchQuery),
            isNetworkSupported,
        );

        return {
            supportedMainnets,
            supportedTestnets,
            unsupportedMainnets,
            unsupportedTestnets,
        };
    },
);
