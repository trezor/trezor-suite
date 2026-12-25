import { type BackendType, getNetwork } from '@suite-common/wallet-config';
import { type Blockchain } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { type BlockchainRootState, selectNetworkBlockchainInfo } from './blockchainReducer';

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

export const getBackendConnection = (blockchain: Blockchain, identity: string | undefined) =>
    (identity === undefined ? undefined : blockchain.identityConnections?.[identity]) ?? blockchain;

export const selectBackendConnection = (
    state: BlockchainRootState,
    symbol: NetworkSymbol,
    identity: string | undefined,
) => getBackendConnection(selectNetworkBlockchainInfo(state, symbol), identity);

export const selectBlockchainSyncTimeout = (state: BlockchainRootState, symbol: NetworkSymbol) =>
    selectNetworkBlockchainInfo(state, symbol).syncTimeout;
