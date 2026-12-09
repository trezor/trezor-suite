import { type AnalyticsDep } from '@suite-common/analytics';
import { type DeviceRootState, selectDevices } from '@suite-common/device';
import { type GetAccountSyncIntervalDep, type NetworksRootState } from '@suite-common/networks';
import { type GetIsWindowVisibleDep } from '@suite-common/suite-types';
import { notificationsActions } from '@suite-common/toast-notifications';
import {
    getNetworkOptional,
    isNetworkSymbol,
    isNetworkUsingExternalBackend,
} from '@suite-common/wallet-config';
import type {
    Account,
    AccountKey,
    CustomBackend,
    GetTradedAccountKeysDep,
} from '@suite-common/wallet-types';
import {
    asAmountSubunit,
    findAccountDevice,
    findAccountsByDescriptor,
    findAccountsByNetwork,
    formatNetworkAmount,
    getAccountIdentity,
    getBackendFromSettings,
    isTrezorConnectBackendType,
    shouldSubscribeBlocks,
    shouldUseIdentities,
    subunitsToUnits,
    tryGetAccountIdentity,
} from '@suite-common/wallet-utils';
import {
    BLOCKCHAIN_EVENT,
    type BlockchainBlock,
    type BlockchainError,
    type BlockchainNotification,
    TrezorBlockchain,
} from '@trezor/blockchain-core';
import { asCoinSymbol } from '@trezor/connect-common';
import { type Getter } from '@trezor/dependency-injection';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices, createThunk } from '@trezor/redux-utils';
import type { TimerId } from '@trezor/type-utils';
import { BigNumber, arrayToDictionary, unique } from '@trezor/utils';

import { BLOCKCHAIN_MODULE_PREFIX, blockchainActions } from './blockchainActions';
import {
    type BlockchainRootState,
    selectCardanoProtocolParameters,
    selectCustomBackends,
    selectIsCustomBackendConfigured,
    selectIsSubscriptionLimitedToWatchedAccount,
    selectNetworkBlockchainInfo,
    selectWatchedAccountKey,
} from './blockchainReducer';
import { selectBlockchainSyncTimeout } from './blockchainSelectors';
import { type AccountsRootState } from '../accounts/accountsReducer';
import { selectAccountByKey, selectAccounts } from '../accounts/accountsSelectors';
import {
    type FetchAndUpdateAccountThunkState,
    fetchAndUpdateAccountThunk,
    reportWalletBalanceThunk,
} from '../accounts/accountsThunks';
import {
    type GetOrFetchRawFeeInfoThunkState,
    getOrFetchRawFeeInfoThunk,
    preloadFeeInfoThunk,
} from '../fees/feesThunks';
import {
    type WalletSettingsRootState,
    selectEnabledNetworks,
} from '../settings/walletSettingsReducer';

type ReconnectBlockchainThunkParams = {
    symbol: NetworkSymbol;
    identity?: string;
};

// call TrezorConnect.unsubscribe, it doesn't cost anything and should emit BLOCKCHAIN.CONNECT or BLOCKCHAIN.ERROR event
export const reconnectBlockchainThunk = createThunk<unknown, ReconnectBlockchainThunkParams, void>(
    `${BLOCKCHAIN_MODULE_PREFIX}/reconnectBlockchainThunk`,
    payload =>
        TrezorBlockchain.unsubscribeFiatRates({
            coin: asCoinSymbol(payload.symbol),
            identity: payload.identity,
        }),
);

const setBackendsToConnect = (backends: CustomBackend[]) =>
    Promise.all(
        backends.map(({ symbol, type, urls }) =>
            TrezorBlockchain.setCustomBackend({
                coin: asCoinSymbol(symbol),
                blockchainLink: {
                    type,
                    url: urls,
                },
            }),
        ),
    );

export type SetCustomBackendThunkState = BlockchainRootState & WalletSettingsRootState;

export const setCustomBackendThunk = createThunk<
    unknown,
    NetworkSymbol,
    { state: SetCustomBackendThunkState }
>(`${BLOCKCHAIN_MODULE_PREFIX}/setCustomBackendThunk`, async (symbol, { dispatch, getState }) => {
    const backends = [
        getBackendFromSettings(symbol, selectNetworkBlockchainInfo(getState(), symbol).backends),
    ];
    const result = await setBackendsToConnect(backends);

    // a disabled network has nothing to sync, so do not open a connection to its backend
    if (selectEnabledNetworks(getState()).includes(symbol)) {
        await dispatch(reconnectBlockchainThunk({ symbol }));
    }

    return result;
});

export type InitBlockchainThunkState = AccountsRootState &
    BlockchainRootState &
    WalletSettingsRootState &
    NetworksRootState;

export type InitBlockchainThunkDeps = WithServices<
    AnalyticsDep & { getDebugSettings: Getter<[], { showConnectLogs?: boolean }> }
>;

export const initBlockchainThunk = createThunk<
    void,
    void,
    { state: InitBlockchainThunkState; extra: InitBlockchainThunkDeps }
>(`${BLOCKCHAIN_MODULE_PREFIX}/initBlockchainThunk`, async (_, { dispatch, getState, extra }) => {
    // The backends log along with Connect.
    await TrezorBlockchain.updateSettings({
        debug: extra.services.getDebugSettings().showConnectLogs,
    });
    TrezorBlockchain.on(BLOCKCHAIN_EVENT, ({ event: _event, ...action }) => dispatch(action));

    await dispatch(preloadFeeInfoThunk());

    // Load custom blockbook backend
    const backends = selectCustomBackends(getState());
    await setBackendsToConnect(backends);

    const accounts = selectAccounts(getState());
    if (accounts.length <= 0) {
        // continue suite initialization
        return;
    }

    const symbols: NetworkSymbol[] = [];
    accounts.forEach(a => {
        if (!symbols.includes(a.symbol)) {
            symbols.push(a.symbol);
        }
    });

    const promises = symbols.map(symbol => dispatch(reconnectBlockchainThunk({ symbol })));
    await Promise.all(promises);

    dispatch(reportWalletBalanceThunk());

    // continue suite initialization
});

const isAccountSubscribable = (account: Account) =>
    !account.failed && isTrezorConnectBackendType(account.backendType);

type SubscribeBlockchainThunkParams = {
    symbol: NetworkSymbol;
    onConnect?: boolean;
};

const findSubscribedAccounts = (
    state: AccountsRootState & BlockchainRootState,
    symbol: NetworkSymbol,
) => {
    const isLimitedToWatched = selectIsSubscriptionLimitedToWatchedAccount(state, symbol);
    const watchedAccountKey = selectWatchedAccountKey(state, symbol);

    return findAccountsByNetwork(symbol, selectAccounts(state))
        .filter(isAccountSubscribable) // do not subscribe accounts with unsupported backend type
        .filter(account => !isLimitedToWatched || account.key === watchedAccountKey);
};

export type SubscribeBlockchainThunkState = AccountsRootState & BlockchainRootState;

// called from WalletMiddleware after ACCOUNT.ADD/UPDATE action
// or after BLOCKCHAIN.CONNECT event (blockchainActions.onConnect)
export const subscribeBlockchainThunk = createThunk<
    unknown,
    SubscribeBlockchainThunkParams,
    { state: SubscribeBlockchainThunkState }
>(
    `${BLOCKCHAIN_MODULE_PREFIX}/subscribeBlockchainThunk`,
    async ({ symbol, onConnect }, { getState }) => {
        const useIdentities = shouldUseIdentities(symbol);
        // Blocks are polled for too, yet drive nothing on a network synced by timer
        // (see onBlockMinedThunk), so a backend billed per poll is not asked for them.
        const isLimitedToWatched = selectIsSubscriptionLimitedToWatchedAccount(getState(), symbol);
        // Don't subscribe to blocks for Solana, this is too intensive
        const blocks = !isLimitedToWatched && shouldSubscribeBlocks(symbol);

        if (onConnect && useIdentities && !isLimitedToWatched) {
            await TrezorBlockchain.subscribe({ coin: asCoinSymbol(symbol), blocks });
        }

        // do NOT subscribe if there are no accounts
        // it leads to websocket disconnection
        const accountsToSubscribe = findSubscribedAccounts(getState(), symbol);
        if (!accountsToSubscribe.length) return;

        const paramsArray = useIdentities
            ? Object.entries(arrayToDictionary(accountsToSubscribe, getAccountIdentity, true)).map(
                  ([identity, accounts]) => ({
                      accounts,
                      coin: asCoinSymbol(symbol),
                      identity,
                      blocks: false,
                  }),
              )
            : [{ accounts: accountsToSubscribe, coin: asCoinSymbol(symbol), blocks }];

        return Promise.all(paramsArray.map(params => TrezorBlockchain.subscribe(params)));
    },
);

export type UnsubscribeBlockchainThunkState = AccountsRootState & BlockchainRootState;

// called from WalletMiddleware after ACCOUNT.REMOVE action
export const unsubscribeBlockchainThunk = createThunk<
    unknown,
    Account[],
    { state: UnsubscribeBlockchainThunkState }
>(`${BLOCKCHAIN_MODULE_PREFIX}/unsubscribeBlockchainThunk`, (removedAccounts, { getState }) => {
    // collect unique symbols
    const symbols = unique(removedAccounts.map(({ symbol }) => symbol));
    const paramsArray = symbols.flatMap<{
        symbol: NetworkSymbol;
        identity?: string;
        blocks?: boolean;
        accounts: Account[];
    }>(symbol => {
        const accountsToSubscribe = findSubscribedAccounts(getState(), symbol);

        if (shouldUseIdentities(symbol)) {
            const accountIdentities = arrayToDictionary(
                accountsToSubscribe,
                getAccountIdentity,
                true,
            );

            const transformedRemovedAccounts = unique(
                removedAccounts.filter(acc => acc.symbol === symbol).map(getAccountIdentity),
            ).map(identity => ({
                symbol,
                identity,
                blocks: false,
                accounts: accountIdentities[identity] ?? [],
            }));

            return [...transformedRemovedAccounts, { symbol, blocks: true, accounts: [] }];
        } else {
            return [{ symbol, accounts: accountsToSubscribe, blocks: true }];
        }
    });

    return Promise.all(
        paramsArray.map(({ accounts, symbol, identity, blocks }) => {
            const params = {
                coin: asCoinSymbol(symbol),
                identity,
                blocks,
            };

            return accounts.length
                ? // there are some accounts left, update subscription
                  TrezorBlockchain.subscribe({ ...params, accounts })
                : // there are no accounts left for this coin, disconnect backend
                  TrezorBlockchain.disconnect(params);
        }),
    );
});

type AccountHistoryWatchParams = { accountKey: AccountKey };

const getWatchedAccountParams = (account: Account) => ({
    accounts: [account],
    coin: asCoinSymbol(account.symbol),
    identity: tryGetAccountIdentity(account),
});

export type WatchAccountHistoryThunkState = AccountsRootState & BlockchainRootState;

// Called while an account's transaction history is on screen. A backend billed per poll watches
// only that account; everywhere else every account is subscribed already and this does nothing.
export const watchAccountHistoryThunk = createThunk<
    void,
    AccountHistoryWatchParams,
    { state: WatchAccountHistoryThunkState }
>(
    `${BLOCKCHAIN_MODULE_PREFIX}/watchAccountHistoryThunk`,
    async ({ accountKey }, { dispatch, getState }) => {
        const account = selectAccountByKey(getState(), accountKey);
        if (
            !account ||
            !isAccountSubscribable(account) ||
            !selectIsSubscriptionLimitedToWatchedAccount(getState(), account.symbol)
        ) {
            return;
        }

        dispatch(blockchainActions.setWatchedAccount({ symbol: account.symbol, accountKey }));
        await TrezorBlockchain.subscribe({
            ...getWatchedAccountParams(account),
            blocks: false,
        });
    },
);

export type UnwatchAccountHistoryThunkState = AccountsRootState & BlockchainRootState;

export const unwatchAccountHistoryThunk = createThunk<
    void,
    AccountHistoryWatchParams,
    { state: UnwatchAccountHistoryThunkState }
>(
    `${BLOCKCHAIN_MODULE_PREFIX}/unwatchAccountHistoryThunk`,
    async ({ accountKey }, { dispatch, getState }) => {
        const account = selectAccountByKey(getState(), accountKey);
        if (!account || !selectIsSubscriptionLimitedToWatchedAccount(getState(), account.symbol)) {
            return;
        }

        // Switching accounts may watch the next one before this one is let go.
        if (selectWatchedAccountKey(getState(), account.symbol) === accountKey) {
            dispatch(
                blockchainActions.setWatchedAccount({
                    symbol: account.symbol,
                    accountKey: undefined,
                }),
            );
        }
        await TrezorBlockchain.unsubscribe(getWatchedAccountParams(account));
    },
);

const tryClearTimeout = (timeout?: TimerId) => {
    if (timeout) clearTimeout(timeout);
};

export type SyncAccountsWithBlockchainThunkState = BlockchainRootState &
    FetchAndUpdateAccountThunkState;

export type SyncAccountsWithBlockchainThunkDeps = WithServices<
    AnalyticsDep &
        GetIsWindowVisibleDep &
        GetTradedAccountKeysDep & { networks: GetAccountSyncIntervalDep }
>;

export const syncAccountsWithBlockchainThunk = createThunk<
    void,
    NetworkSymbol,
    {
        state: SyncAccountsWithBlockchainThunkState;
        extra: SyncAccountsWithBlockchainThunkDeps;
    }
>(
    `${BLOCKCHAIN_MODULE_PREFIX}/syncAccountsThunk`,
    async (symbol, { getState, dispatch, extra }) => {
        const accounts = selectAccounts(getState());
        const {
            services: {
                getIsWindowVisible,
                networks: { getAccountSyncInterval },
            },
        } = extra;
        const isWindowVisible = getIsWindowVisible();

        // First clear, to cancel last planned sync
        tryClearTimeout(selectBlockchainSyncTimeout(getState(), symbol));

        // Sync only when the app window is active
        const shouldSync = isWindowVisible;

        if (shouldSync) {
            const visibleAccounts = findAccountsByNetwork(symbol, accounts).filter(
                account => account.visible,
            );

            await Promise.all(
                visibleAccounts.map(account =>
                    dispatch(fetchAndUpdateAccountThunk({ accountKey: account.key })),
                ),
            );
        }

        // Second clear, just to be sure that no other sync was planned while executing this one
        tryClearTimeout(selectBlockchainSyncTimeout(getState(), symbol));

        const timeout = setTimeout(
            () => dispatch(syncAccountsWithBlockchainThunk(symbol)),
            getAccountSyncInterval(symbol),
        );

        dispatch(blockchainActions.synced({ symbol, timeout }));
    },
);

type OnBlockchainConnectThunkState = SyncAccountsWithBlockchainThunkState &
    GetOrFetchRawFeeInfoThunkState;

type OnBlockchainConnectThunkDeps = SyncAccountsWithBlockchainThunkDeps;

export const onBlockchainConnectThunk = createThunk<
    void,
    string,
    {
        state: OnBlockchainConnectThunkState;
        extra: OnBlockchainConnectThunkDeps;
    }
>(`${BLOCKCHAIN_MODULE_PREFIX}/onBlockchainConnectThunk`, async (symbol, { dispatch }) => {
    const network = getNetworkOptional(symbol.toLowerCase());
    if (!network) return;

    await dispatch(getOrFetchRawFeeInfoThunk({ networkSymbol: network.symbol }));

    await dispatch(subscribeBlockchainThunk({ symbol: network.symbol, onConnect: true }));
    // update accounts for connected network
    await dispatch(syncAccountsWithBlockchainThunk(network.symbol));
    dispatch(blockchainActions.connected(network.symbol));
});

type OnBlockMinedThunkState = SyncAccountsWithBlockchainThunkState;

type OnBlockMinedThunkDeps = SyncAccountsWithBlockchainThunkDeps;

export const onBlockMinedThunk = createThunk<
    unknown,
    BlockchainBlock,
    {
        state: OnBlockMinedThunkState;
        extra: OnBlockMinedThunkDeps;
    }
>(`${BLOCKCHAIN_MODULE_PREFIX}/onBlockMinedThunk`, (block, { dispatch, getState }) => {
    const symbol = block.coin.shortcut.toLowerCase();

    if (!isNetworkSymbol(symbol)) {
        return;
    }

    // Don't sync fast networks running on our metered external backend because a new block is
    // emitted every few seconds (Solana ~333ms, EVMs 0.3s-3s); the periodic timer in
    // syncAccountsWithBlockchainThunk and account subscriptions keep them updated instead.
    // A custom backend is the user's own infrastructure, so the metered concern no longer applies.
    if (
        isNetworkUsingExternalBackend(symbol) &&
        !selectIsCustomBackendConfigured(getState(), symbol)
    ) {
        return;
    }

    return dispatch(syncAccountsWithBlockchainThunk(symbol));
});

type UpdateCardanoProtocolParametersThunkState = BlockchainRootState;

// Cardano protocol parameters can change only at an epoch boundary, so they're read again for
// a block of another epoch. Other blocks dispatch no actions, as this runs for every block.
export const updateCardanoProtocolParametersThunk = createThunk<
    void,
    BlockchainBlock,
    { state: UpdateCardanoProtocolParametersThunkState }
>(
    `${BLOCKCHAIN_MODULE_PREFIX}/updateCardanoProtocolParametersThunk`,
    async (block, { dispatch }) => {
        const symbol = asNetworkSymbol(block.coin.shortcut.toLowerCase());
        const response = await TrezorBlockchain.getInfo({ coin: asCoinSymbol(symbol) });

        if (!response.success) return;

        dispatch(blockchainActions.setCardanoProtocolParameters({ ...response.payload, symbol }));
    },
    {
        condition: ({ coin, epoch }, { getState }) => {
            const symbol = coin.shortcut.toLowerCase();

            return (
                epoch !== undefined &&
                isNetworkSymbol(symbol) &&
                epoch !== selectCardanoProtocolParameters(getState(), symbol)?.epoch
            );
        },
    },
);

type OnBlockchainNotificationThunkState = DeviceRootState &
    SyncAccountsWithBlockchainThunkState &
    WalletSettingsRootState;

type OnBlockchainNotificationThunkDeps = WithServices<
    AnalyticsDep & GetIsWindowVisibleDep & GetTradedAccountKeysDep
>;

export const onBlockchainNotificationThunk = createThunk<
    void,
    BlockchainNotification,
    {
        state: OnBlockchainNotificationThunkState;
        extra: OnBlockchainNotificationThunkDeps;
    }
>(`${BLOCKCHAIN_MODULE_PREFIX}/onNotificationThunk`, (payload, { dispatch, getState, extra }) => {
    const { descriptor, tx } = payload.notification;
    const symbol = payload.coin.shortcut.toLowerCase();
    if (!isNetworkSymbol(symbol)) {
        return;
    }

    const networkAccounts = findAccountsByNetwork(symbol, selectAccounts(getState()));
    const accounts = findAccountsByDescriptor(descriptor, networkAccounts);
    if (!accounts.length) {
        return;
    }

    // @ts-expect-error: indexing with noUncheckedIndexedAccess
    const account: (typeof accounts)[number] = accounts[0];

    // ripple worker sends two notifications for the same tx (pending + confirmed/rejected)
    // dispatch only recv notifications
    if (tx.type === 'recv' && !tx.blockHeight) {
        const accountDevice = findAccountDevice(account, selectDevices(getState()));

        const token = tx.tokens?.[0];

        const amount = token
            ? subunitsToUnits({
                  value: asAmountSubunit(new BigNumber(token.amount ?? '0')),
                  decimals: token.decimals,
              }).toString()
            : formatNetworkAmount(tx.amount, account.symbol);

        dispatch(
            notificationsActions.addEvent({
                type: 'tx-received',
                amount,
                device: accountDevice,
                token,
                descriptor: account.descriptor,
                symbol: account.symbol,
                txid: tx.txid,
                style: { maxWidth: 'auto' },
            }),
        );
    }

    // it's pointless to fetch ripple accounts
    // TODO: investigate more how to keep ripple pending tx until they are confirmed/rejected
    // xrpl.js doesn't send "pending" txs in history
    if (account.networkType === 'ripple') return;

    // Refetch only descriptor-matched accounts instead of every account on this symbol.
    // The previous symbol-wide sync caused N getAccountInfo calls per notification for users
    // with N accounts on the same network, hammering blockbook at ~10k connections.
    // Periodic background sync still runs on its own timer chain (seeded by
    // onBlockchainConnectThunk), so unrelated accounts stay up to date.
    //
    // While the window is hidden, the refetch is skipped and the notification is thereby
    // dropped for good (it is a one-shot push event, nothing queues or replays it) — the
    // suite walletMiddleware compensates by refetching accounts with pending transactions
    // when the window becomes visible again.
    const { getIsWindowVisible } = extra.services;
    if (!getIsWindowVisible()) return;

    accounts.forEach(matchedAccount =>
        dispatch(fetchAndUpdateAccountThunk({ accountKey: matchedAccount.key })),
    );
});

type OnBlockchainDisconnectThunkState = SyncAccountsWithBlockchainThunkState;

type OnBlockchainDisconnectThunkDeps = SyncAccountsWithBlockchainThunkDeps;

export const onBlockchainDisconnectThunk = createThunk<
    void,
    BlockchainError,
    {
        state: OnBlockchainDisconnectThunkState;
        extra: OnBlockchainDisconnectThunkDeps;
    }
>(
    `${BLOCKCHAIN_MODULE_PREFIX}/onBlockchainDisconnectThunk`,
    (error, { dispatch, getState, extra }) => {
        const network = getNetworkOptional(error.coin.shortcut.toLowerCase());
        if (!network) return;

        const { symbol } = network;
        const blockchain = selectNetworkBlockchainInfo(getState(), symbol);
        const hasAccounts = findAccountsByNetwork(symbol, selectAccounts(getState())).length > 0;

        /**
         * Without accounts there is nothing to sync, so stop the chain (coin disabled, last account removed).
         * BLOCKCHAIN.CONNECT re-seeds it when the network is used again.
         */
        if (!hasAccounts) {
            if (blockchain.syncTimeout) {
                tryClearTimeout(blockchain.syncTimeout);
                dispatch(blockchainActions.synced({ symbol, timeout: undefined }));
            }

            return;
        }

        /**
         * While accounts exist, an error must never kill the sync chain.
         * - EVM networks keep one websocket per wallet identity plus a default one,
         *   and each of them posts a coin-level BLOCKCHAIN.ERROR when it drops — including terminal disconnects
         *   that are never followed by a CONNECT that would re-seed the chain
         * - An armed timer re-arms itself in syncAccountsWithBlockchainThunk,
         *   and its account fetches fail harmlessly while the backend is down
         *   and drive the lazy reconnection once it is back — so keep it,
         *   and arm a new one only when none is left
         *   (also guards against repeated errors from a failing reconnection loop endlessly deferring the next sync).
         */
        if (!blockchain.syncTimeout) {
            const { getAccountSyncInterval } = extra.services.networks;
            const timeout = setTimeout(
                () => dispatch(syncAccountsWithBlockchainThunk(symbol)),
                getAccountSyncInterval(symbol),
            );
            dispatch(blockchainActions.synced({ symbol, timeout }));
        }
    },
);
