import { type PayloadAction } from '@reduxjs/toolkit';

import { type LegacyNetworkSymbol } from '@suite-common/legacy-network-config';
import { type NetworksRootState, selectSupportedNetworkSymbols } from '@suite-common/networks';
import {
    getNetworkOptional,
    isNetworkUsingExternalRpcBackend,
    networksCollection,
} from '@suite-common/wallet-config';
import { type Blockchain, type BlockchainNetworks } from '@suite-common/wallet-types';
import { getCustomBackends } from '@suite-common/wallet-utils';
import {
    BLOCKCHAIN,
    type BlockchainBlock,
    type BlockchainError,
    type BlockchainInfo,
    type BlockchainReconnecting,
} from '@trezor/blockchain-core';
import { type NetworkSymbol } from '@trezor/network-module-types';
import {
    type ActionTypesDep,
    type ReducersDep,
    createReducerWithExtraDeps,
    createWeakMapSelector,
} from '@trezor/redux-utils';

import { blockchainActions } from './blockchainActions';
import {
    type WalletSettingsRootState,
    selectEnabledNetworks,
} from '../settings/walletSettingsReducer';

export type BlockchainState = BlockchainNetworks;

const initialStatePredefined: Partial<BlockchainState> = {};

export type BlockchainRootState = { wallet: { blockchain: BlockchainState } };

// fill initial state, those values will be changed by BLOCKCHAIN.UPDATE_FEE action
export const blockchainInitialState: BlockchainNetworks = networksCollection.reduce(
    (state, network) => {
        state[network.symbol as LegacyNetworkSymbol] = {
            connected: false,
            blockHash: '0',
            blockHeight: 0,
            version: '0',
            backends:
                network.symbol === 'regtest'
                    ? {
                          selected: 'blockbook',
                          urls: {
                              blockbook: ['http://localhost:19121'],
                          },
                      }
                    : {},
        };

        return state;
    },
    initialStatePredefined as BlockchainState,
);

const writeIdentityConnection = (
    state: BlockchainState,
    symbol: NetworkSymbol,
    identity: string,
    data: Partial<NonNullable<Blockchain['identityConnections']>[string]>,
) => {
    const blockchain = state[symbol as LegacyNetworkSymbol];
    const connections = blockchain.identityConnections ?? (blockchain.identityConnections = {});
    connections[identity] = {
        ...(connections[identity] ?? { connected: false }),
        ...data,
    };
};

const connect = (draft: BlockchainState, info: BlockchainInfo) => {
    const network = getNetworkOptional(info.coin.shortcut.toLowerCase());
    if (!network) return;

    if (info.identity) {
        writeIdentityConnection(draft, network.symbol, info.identity, {
            connected: true,
            error: undefined,
            errorCode: undefined,
            reconnectionTime: undefined,
        });

        return;
    }

    const prev = draft[network.symbol as LegacyNetworkSymbol];
    draft[network.symbol as LegacyNetworkSymbol] = {
        url: info.url,
        connected: true,
        blockHash: info.blockHash,
        blockHeight: info.blockHeight,
        version: info.version,
        cardanoProtocolParameters: info.cardanoProtocolParameters ?? prev.cardanoProtocolParameters,
        consensusBranchId: info.consensusBranchId ?? prev.consensusBranchId,
        backends: draft[network.symbol as LegacyNetworkSymbol].backends,
        identityConnections: draft[network.symbol as LegacyNetworkSymbol].identityConnections,
        watchedAccountKey: draft[network.symbol as LegacyNetworkSymbol].watchedAccountKey,
    };
};

const error = (draft: BlockchainState, payload: BlockchainError) => {
    const {
        error,
        code: errorCode,
        identity,
        coin: { shortcut: symbol },
    } = payload;
    const network = getNetworkOptional(symbol.toLowerCase());
    if (!network) return;

    if (identity) {
        writeIdentityConnection(draft, network.symbol, identity, {
            connected: false,
            error,
            errorCode,
        });
    } else {
        draft[network.symbol as LegacyNetworkSymbol] = {
            ...draft[network.symbol as LegacyNetworkSymbol],
            connected: false,
            error,
            errorCode,
        };
        delete draft[network.symbol as LegacyNetworkSymbol].url;
    }
};

const update = (draft: BlockchainState, block: BlockchainBlock) => {
    const network = getNetworkOptional(block.coin.shortcut.toLowerCase());
    if (!network) return;

    draft[network.symbol as LegacyNetworkSymbol] = {
        ...draft[network.symbol as LegacyNetworkSymbol],
        blockHash: block.blockHash,
        blockHeight: block.blockHeight,
    };
};

const reconnecting = (draft: BlockchainState, payload: BlockchainReconnecting) => {
    const network = getNetworkOptional(payload.coin.shortcut.toLowerCase());
    if (!network) return;

    if (payload.identity) {
        writeIdentityConnection(draft, network.symbol, payload.identity, {
            reconnectionTime: payload.time,
        });
    } else {
        draft[network.symbol as LegacyNetworkSymbol] = {
            ...draft[network.symbol as LegacyNetworkSymbol],
            reconnectionTime: payload.time,
        };
    }
};

export type BlockchainReducerDeps = ActionTypesDep<'storageLoad'> &
    ReducersDep<'storageLoadBlockchain'>;

export const prepareBlockchainReducer = createReducerWithExtraDeps(
    blockchainInitialState,
    (builder, extra: BlockchainReducerDeps) => {
        builder
            .addCase(blockchainActions.synced, (state, action) => {
                state[action.payload.symbol as LegacyNetworkSymbol].syncTimeout =
                    action.payload.timeout;
            })
            .addCase(blockchainActions.setBackend, (state, action) => {
                const { symbol, type } = action.payload;
                if (type === 'default') {
                    delete state[symbol as LegacyNetworkSymbol].backends.selected;
                } else if (!action.payload.urls.length) {
                    delete state[symbol as LegacyNetworkSymbol].backends.selected;
                    delete state[symbol as LegacyNetworkSymbol].backends.urls?.[type];
                } else {
                    state[symbol as LegacyNetworkSymbol].backends.selected = type;
                    state[symbol as LegacyNetworkSymbol].backends.urls = {
                        ...state[symbol as LegacyNetworkSymbol].backends.urls,
                        [type]: action.payload.urls,
                    };
                }
            })
            .addCase(blockchainActions.setCardanoProtocolParameters, (state, action) => {
                const { symbol, cardanoProtocolParameters } = action.payload;
                if (cardanoProtocolParameters) {
                    state[symbol as LegacyNetworkSymbol].cardanoProtocolParameters =
                        cardanoProtocolParameters;
                }
            })
            .addCase(blockchainActions.setWatchedAccount, (state, action) => {
                state[action.payload.symbol as LegacyNetworkSymbol].watchedAccountKey =
                    action.payload.accountKey;
            })
            .addCase(blockchainActions.setBackendGapLimit, (state, action) => {
                const { symbol, gapLimit } = action.payload;
                if (gapLimit === undefined) {
                    delete state[symbol as LegacyNetworkSymbol].backends.gapLimit;
                } else {
                    state[symbol as LegacyNetworkSymbol].backends.gapLimit = gapLimit;
                }
            })
            .addCase(extra.actionTypes.storageLoad, extra.reducers.storageLoadBlockchain)
            .addMatcher(
                action => action.type === BLOCKCHAIN.CONNECT,
                (state, { payload }: PayloadAction<BlockchainInfo>) => {
                    connect(state, payload);
                },
            )
            .addMatcher(
                action => action.type === BLOCKCHAIN.ERROR,
                (state, { payload }: PayloadAction<BlockchainError>) => {
                    error(state, payload);
                },
            )
            .addMatcher(
                action => action.type === BLOCKCHAIN.RECONNECTING,
                (state, { payload }: PayloadAction<BlockchainReconnecting>) => {
                    reconnecting(state, payload);
                },
            )
            .addMatcher(
                action => action.type === BLOCKCHAIN.BLOCK,
                (state, { payload }: PayloadAction<BlockchainBlock>) => {
                    update(state, payload);
                },
            );
    },
);

const createMemoizedSelector = createWeakMapSelector.withTypes<
    BlockchainRootState & WalletSettingsRootState
>();

export const selectBlockchainState = (state: BlockchainRootState) => state.wallet.blockchain;

export const selectNetworkBlockchainInfo = (state: BlockchainRootState, symbol: NetworkSymbol) =>
    state.wallet.blockchain[symbol as LegacyNetworkSymbol];

export const selectBlockchainUrlBySymbol = (state: BlockchainRootState, symbol: NetworkSymbol) =>
    selectNetworkBlockchainInfo(state, symbol)?.url;

export const selectBlockchainHeightBySymbol = createMemoizedSelector(
    [selectNetworkBlockchainInfo],
    blockchain => blockchain?.blockHeight ?? null,
);

export const selectBlockchainBlockInfoBySymbol = createMemoizedSelector(
    [selectNetworkBlockchainInfo],
    blockchain => ({
        blockhash: blockchain.blockHash,
        blockHeight: blockchain.blockHeight,
    }),
);

export const selectBlockchainBackendType = createMemoizedSelector(
    [selectNetworkBlockchainInfo],
    blockchain => blockchain.backends.selected,
);

export const selectIsCustomBackendConfigured = createMemoizedSelector(
    [selectBlockchainBackendType],
    backendType => !!backendType,
);

export const selectWatchedAccountKey = (state: BlockchainRootState, symbol: NetworkSymbol) =>
    selectNetworkBlockchainInfo(state, symbol)?.watchedAccountKey;

/**
 * A backend that can only poll for account activity is billed per poll, so on Trezor's own endpoint
 * it watches just the account whose history is on screen. A custom backend is the user's own
 * infrastructure and keeps watching every account.
 */
export const selectIsSubscriptionLimitedToWatchedAccount = (
    state: BlockchainRootState,
    symbol: NetworkSymbol,
) =>
    isNetworkUsingExternalRpcBackend(symbol) &&
    !selectNetworkBlockchainInfo(state, symbol)?.backends.selected;

export const selectGapLimit = (state: BlockchainRootState, symbol: NetworkSymbol) =>
    state.wallet.blockchain[symbol as LegacyNetworkSymbol]?.backends.gapLimit;

export const selectCardanoProtocolParameters = (
    state: BlockchainRootState,
    symbol: NetworkSymbol,
) => selectNetworkBlockchainInfo(state, symbol)?.cardanoProtocolParameters;

export const selectConsensusBranchId = (state: BlockchainRootState, symbol: NetworkSymbol) =>
    selectNetworkBlockchainInfo(state, symbol)?.consensusBranchId;

const createNetworkMemoizedSelector = createWeakMapSelector.withTypes<
    BlockchainRootState & WalletSettingsRootState & NetworksRootState
>();

export const selectCustomBackends = createWeakMapSelector.withTypes<
    BlockchainRootState & NetworksRootState
>()([selectBlockchainState, selectSupportedNetworkSymbols], (blockchainState, supportedNetworks) =>
    getCustomBackends(blockchainState, supportedNetworks),
);

export const selectEnabledCustomBackends = createNetworkMemoizedSelector(
    [selectCustomBackends, selectEnabledNetworks],
    (customBackends, enabledNetworks) =>
        customBackends
            .map(({ symbol }) => symbol)
            .filter(symbol => enabledNetworks.includes(symbol)),
);
