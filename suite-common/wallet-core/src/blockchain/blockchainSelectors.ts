import { type NetworksRootState } from '@suite-common/networks';
import { type BackendType, getNetwork } from '@suite-common/wallet-config';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createWeakMapSelector } from '@trezor/redux-utils';

import {
    type BlockchainRootState,
    selectCustomBackends,
    selectNetworkBlockchainInfo,
} from './blockchainReducer';
import {
    type WalletSettingsRootState,
    selectEnabledNetworks,
    selectIsMevProtectionEnabled,
} from '../settings/walletSettingsReducer';

const isMevRelayAvailableOnBackend = (customBackendType: BackendType | undefined) =>
    customBackendType !== 'evm-rpc' && customBackendType !== 'solana';

export const selectActiveBackendType = (
    state: BlockchainRootState,
    symbol: NetworkSymbol,
): BackendType | undefined => selectNetworkBlockchainInfo(state, symbol).backends.selected;

export const selectIsElectrumBackendSelected = (
    state: BlockchainRootState,
    symbol: NetworkSymbol,
): boolean => selectActiveBackendType(state, symbol) === 'electrum';

/** The type of the backend the network is read from: the custom one, else the network's default. */
export const selectEffectiveBackendType = (
    state: BlockchainRootState,
    symbol: NetworkSymbol,
): BackendType | undefined =>
    selectActiveBackendType(state, symbol) ?? getNetwork(symbol).backendOptions[0]?.type;

export const selectBlockchainError = (state: BlockchainRootState, symbol: NetworkSymbol) =>
    selectNetworkBlockchainInfo(state, symbol).error;

export const selectBlockchainReconnectionTime = (
    state: BlockchainRootState,
    symbol: NetworkSymbol,
) => selectNetworkBlockchainInfo(state, symbol).reconnectionTime;

export const selectBlockchainIdentityConnections = (
    state: BlockchainRootState,
    symbol: NetworkSymbol,
) => selectNetworkBlockchainInfo(state, symbol).identityConnections;

export const selectBlockchainSyncTimeout = (state: BlockchainRootState, symbol: NetworkSymbol) =>
    selectNetworkBlockchainInfo(state, symbol).syncTimeout;

export const selectIsMevRelayAvailable = (
    state: BlockchainRootState,
    symbol: NetworkSymbol,
): boolean => isMevRelayAvailableOnBackend(selectActiveBackendType(state, symbol));

export const selectIsPushMevProtected = (
    state: BlockchainRootState & WalletSettingsRootState,
    symbol: NetworkSymbol,
    isMevProtectionFeatureEnabled: boolean,
): boolean =>
    isMevProtectionFeatureEnabled &&
    selectIsMevProtectionEnabled(state) &&
    getNetwork(symbol).features.includes('mev-protection') &&
    selectIsMevRelayAvailable(state, symbol);

export const selectNetworksWithoutMevRelay = createWeakMapSelector.withTypes<
    BlockchainRootState & NetworksRootState & WalletSettingsRootState
>()([selectCustomBackends, selectEnabledNetworks], (customBackends, enabledNetworks) =>
    customBackends
        .filter(
            ({ symbol, type }) =>
                enabledNetworks.includes(symbol) &&
                !isMevRelayAvailableOnBackend(type) &&
                getNetwork(symbol).features.includes('mev-protection'),
        )
        .map(({ symbol }) => symbol),
);
