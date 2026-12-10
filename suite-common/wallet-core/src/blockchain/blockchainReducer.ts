import { type PayloadAction } from '@reduxjs/toolkit';

import { type NetworksRootState, selectSupportedNetworkSymbols } from '@suite-common/networks';
import { getNetworkOptional, networksCollection } from '@suite-common/wallet-config';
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

export type BlockchainRootState = { wallet: { blockchain: BlockchainState } };

export const DEFAULT_BLOCKCHAIN: Readonly<Blockchain> = {
    connected: false,
    blockHash: '0',
    blockHeight: 0,
    version: '0',
    backends: {},
};

const createDefaultBlockchain = (symbol: NetworkSymbol): Blockchain => ({
    ...DEFAULT_BLOCKCHAIN,
    backends:
        symbol === 'regtest'
            ? {
                  selected: 'blockbook',
                  urls: {
                      blockbook: ['http://localhost:19121'],
                  },
              }
            : {},
});

const ensureBlockchain = (state: BlockchainState, symbol: NetworkSymbol): Blockchain => {
    const existing = state[symbol];
    if (existing) return existing;

    const created = createDefaultBlockchain(symbol);
    state[symbol] = created;

    return created;
};

// fill initial state, those values will be changed by BLOCKCHAIN.UPDATE_FEE action
export const blockchainInitialState: BlockchainNetworks =
    networksCollection.reduce<BlockchainState>((state, network) => {
        state[network.symbol] = createDefaultBlockchain(network.symbol);

        return state;
    }, {});

const writeIdentityConnection = (
    state: BlockchainState,
    symbol: NetworkSymbol,
    identity: string,
    data: Partial<NonNullable<Blockchain['identityConnections']>[string]>,
) => {
    const blockchain = ensureBlockchain(state, symbol);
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

    const prev = ensureBlockchain(draft, network.symbol);
    draft[network.symbol] = {
        url: info.url,
        connected: true,
        blockHash: info.blockHash,
        blockHeight: info.blockHeight,
        version: info.version,
        cardanoProtocolParameters: info.cardanoProtocolParameters ?? prev.cardanoProtocolParameters,
        consensusBranchId: info.consensusBranchId ?? prev.consensusBranchId,
        backends: prev.backends,
        identityConnections: prev.identityConnections,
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
        const prev = ensureBlockchain(draft, network.symbol);
        const next: Blockchain = {
            ...prev,
            connected: false,
            error,
            errorCode,
        };
        delete next.url;
        draft[network.symbol] = next;
    }
};

const update = (draft: BlockchainState, block: BlockchainBlock) => {
    const network = getNetworkOptional(block.coin.shortcut.toLowerCase());
    if (!network) return;

    const prev = ensureBlockchain(draft, network.symbol);
    draft[network.symbol] = {
        ...prev,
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
        const prev = ensureBlockchain(draft, network.symbol);
        draft[network.symbol] = {
            ...prev,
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
                ensureBlockchain(state, action.payload.symbol).syncTimeout = action.payload.timeout;
            })
            .addCase(blockchainActions.setBackend, (state, action) => {
                const { symbol, type } = action.payload;
                const blockchain = ensureBlockchain(state, symbol);
                if (type === 'default') {
                    delete blockchain.backends.selected;
                } else if (!action.payload.urls.length) {
                    delete blockchain.backends.selected;
                    delete blockchain.backends.urls?.[type];
                } else {
                    blockchain.backends.selected = type;
                    blockchain.backends.urls = {
                        ...blockchain.backends.urls,
                        [type]: action.payload.urls,
                    };
                }
            })
            .addCase(blockchainActions.setCardanoProtocolParameters, (state, action) => {
                const { symbol, cardanoProtocolParameters } = action.payload;
                if (cardanoProtocolParameters) {
                    ensureBlockchain(state, symbol).cardanoProtocolParameters =
                        cardanoProtocolParameters;
                }
            })
            .addCase(blockchainActions.setBackendGapLimit, (state, action) => {
                const { symbol, gapLimit } = action.payload;
                const blockchain = ensureBlockchain(state, symbol);
                if (gapLimit === undefined) {
                    delete blockchain.backends.gapLimit;
                } else {
                    blockchain.backends.gapLimit = gapLimit;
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

export const selectNetworkBlockchainInfo = (
    state: BlockchainRootState,
    symbol: NetworkSymbol,
): Blockchain => state.wallet.blockchain[symbol] ?? DEFAULT_BLOCKCHAIN;

/**
 * The connection an account is loaded through: the one of its identity where it connects under
 * one, as Ethereum accounts do, else the one the network shares.
 */
export const getBackendConnection = (blockchain: Blockchain, identity: string | undefined) =>
    (identity === undefined ? undefined : blockchain.identityConnections?.[identity]) ?? blockchain;

export const selectBlockchainUrlBySymbol = (state: BlockchainRootState, symbol: NetworkSymbol) =>
    selectNetworkBlockchainInfo(state, symbol).url;

export const selectBlockchainHeightBySymbol = createMemoizedSelector(
    [selectNetworkBlockchainInfo],
    blockchain => blockchain.blockHeight,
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

export const selectGapLimit = (state: BlockchainRootState, symbol: NetworkSymbol) =>
    state.wallet.blockchain[symbol]?.backends.gapLimit;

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
