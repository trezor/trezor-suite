import { type AnalyticsDep, events } from '@suite-common/analytics';
import { type DeviceRootState, selectDevices } from '@suite-common/device';
import { getTxsPerPage } from '@suite-common/suite-utils';
import {
    type NotificationsRootState,
    notificationsActions,
    selectIsEarnTransactionConfirmationNotified,
} from '@suite-common/toast-notifications';
import {
    type TokenDefinitionsRootState,
    selectCoinDefinitions,
} from '@suite-common/token-definitions';
import { getNetworkFeatures } from '@suite-common/wallet-config';
import {
    type Account,
    type AccountKey,
    type GetTradedAccountKeysDep,
} from '@suite-common/wallet-types';
import {
    analyzeTransactions,
    asAmountSubunit,
    findAccountDevice,
    formatNetworkAmount,
    getAccountTransactions,
    isAccountOutdated,
    isDirectRpcBackendType,
    isPending,
    isTrezorConnectBackendType,
    subunitsToUnits,
    tryGetAccountIdentity,
} from '@suite-common/wallet-utils';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import {
    type AccountInfo,
    type GetAccountInfo as GetAccountInfoParams,
    type StaticSessionId,
    type TokenInfo,
} from '@trezor/connect';
import { asCoinSymbol } from '@trezor/connect-common';
import { type WithServices, createThunk } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { reportWalletBalanceDebounced } from './accountBalanceAnalytics';
import { accountsActions } from './accountsActions';
import { ACCOUNTS_MODULE_PREFIX } from './accountsConstants';
import {
    getAccountInfoAnalyticsPayload,
    isAccountActiveForAnalytics,
} from './accountsInfoAnalytics';
import { type AccountsRootState } from './accountsReducer';
import { accountRefreshed } from './accountsRefreshTimeReducer';
import { selectAccountByKey, selectAccountsByDeviceState } from './accountsSelectors';
import {
    type BlockchainRootState,
    selectBlockchainHeightBySymbol,
    selectGapLimit,
} from '../blockchain/blockchainReducer';
import { type WalletSettingsRootState } from '../settings/walletSettingsReducer';
import {
    type StellarContractTokensRootState,
    selectStellarContractTokens,
} from '../token/stellarContractTokensSlice';
import { transactionsActions } from '../transactions/transactionsActions';
import { type TransactionsRootState } from '../transactions/transactionsReducerTypes';
import {
    selectEvmPrivatePendingHint,
    selectTransactions,
} from '../transactions/transactionsSelectors';

// The cheap first request of a refresh. Blockbook reports enough in `basic` to tell that
// something changed; a plain RPC node reports no transaction count, so there the token list is the
// only thing that gives an incoming token transfer away.
const getRefreshDetails = (account: Account): GetAccountInfoParams['details'] => {
    if (account.networkType === 'solana') return 'txids';
    if (isDirectRpcBackendType(account.backendType)) return 'tokens';

    return 'basic';
};

const fetchAccountTokens = async (account: Account, payloadTokens: AccountInfo['tokens']) => {
    const tokens: TokenInfo[] = [];

    // Stellar: All tokens with active trustlines are already in payload (even with 0 balance).
    if (account.networkType === 'stellar') {
        return tokens;
    }

    const isEvmNetwork = account.networkType === 'ethereum';

    // get list of tokens that are not included in default response, their balances need to be fetched
    const customTokens =
        account.tokens?.filter(
            t =>
                !payloadTokens?.some(p =>
                    isEvmNetwork
                        ? p.contract.toLowerCase() === t.contract.toLowerCase()
                        : p.contract === t.contract,
                ),
        ) ?? [];

    const promises = customTokens.map(t =>
        TrezorBlockchain.getAccountInfo({
            coin: asCoinSymbol(account.symbol),
            identity: tryGetAccountIdentity(account),
            descriptor: account.descriptor,
            details: 'tokenBalances',
            contractFilter: t.contract,
            protocols: isEvmNetwork ? ['erc4626'] : undefined,
        }),
    );

    const results = await Promise.all(promises);

    results.forEach(res => {
        if (res.success && res.payload.tokens) {
            tokens.push(...res.payload.tokens);
        }
    });

    return tokens;
};

export type ReportWalletBalanceThunkState = AccountsRootState;

export type ReportWalletBalanceThunkDeps = WithServices<AnalyticsDep>;

export const reportWalletBalanceThunk = createThunk<
    void,
    void,
    { state: ReportWalletBalanceThunkState; extra: ReportWalletBalanceThunkDeps }
>(`${ACCOUNTS_MODULE_PREFIX}/reportWalletBalance`, (_, { getState, extra }) => {
    reportWalletBalanceDebounced({
        getState,
        analytics: extra.services.analytics,
    });
});

const reportAccountsInfo = (
    accounts: Account[],
    state: TokenDefinitionsRootState,
    services: AnalyticsDep & GetTradedAccountKeysDep,
) => {
    const tradedAccountKeys = services.getTradedAccountKeys();

    accounts.forEach(account => {
        if (!isAccountActiveForAnalytics(account)) return;

        const tokenDefinitions = selectCoinDefinitions(state, account.symbol);
        // wait for token definitions before reporting, otherwise the account would be deduped with an
        // incorrect token list with phishing tokens could be reported
        const requiresTokenDefinitions = getNetworkFeatures(account.symbol).includes(
            'coin-definitions',
        );
        if (requiresTokenDefinitions && !tokenDefinitions?.data) return;

        services.analytics.report({
            type: events.accountsInfoEvent.name,
            payload: getAccountInfoAnalyticsPayload(
                account,
                tokenDefinitions,
                tradedAccountKeys.includes(account.key),
            ),
        });
    });
};

export type ReportAccountInfoThunkState = AccountsRootState & TokenDefinitionsRootState;

export type ReportAccountInfoThunkDeps = WithServices<AnalyticsDep & GetTradedAccountKeysDep>;

export const reportAccountInfoThunk = createThunk<
    void,
    AccountKey,
    { state: ReportAccountInfoThunkState; extra: ReportAccountInfoThunkDeps }
>(`${ACCOUNTS_MODULE_PREFIX}/reportAccountInfo`, (accountKey, { getState, extra }) => {
    const account = selectAccountByKey(getState(), accountKey);
    if (!account) return;

    reportAccountsInfo([account], getState(), extra.services);
});

export type ReportDeviceAccountsInfoThunkState = ReportAccountInfoThunkState;

export type ReportDeviceAccountsInfoThunkDeps = ReportAccountInfoThunkDeps;

export const reportDeviceAccountsInfoThunk = createThunk<
    void,
    StaticSessionId,
    { state: ReportDeviceAccountsInfoThunkState; extra: ReportDeviceAccountsInfoThunkDeps }
>(`${ACCOUNTS_MODULE_PREFIX}/reportDeviceAccountsInfo`, (staticSessionId, { getState, extra }) => {
    reportAccountsInfo(
        selectAccountsByDeviceState(getState(), staticSessionId),
        getState(),
        extra.services,
    );
});

// Left here for clarity, but shouldn't be called anywhere but in blockchainActions.syncAccounts
// as we usually want to update all accounts for a single coin at once
type FetchAndUpdateAccountThunkParams = {
    accountKey: AccountKey;
    forceFullRefresh?: boolean;
};

export type FetchAndUpdateAccountThunkState = AccountsRootState &
    BlockchainRootState &
    DeviceRootState &
    NotificationsRootState &
    StellarContractTokensRootState &
    TokenDefinitionsRootState &
    TransactionsRootState &
    WalletSettingsRootState;

export type FetchAndUpdateAccountThunkDeps = WithServices<AnalyticsDep & GetTradedAccountKeysDep>;

export const fetchAndUpdateAccountThunk = createThunk<
    void,
    FetchAndUpdateAccountThunkParams,
    { state: FetchAndUpdateAccountThunkState; extra: FetchAndUpdateAccountThunkDeps }
>(
    `${ACCOUNTS_MODULE_PREFIX}/fetchAndUpdateAccountThunk`,
    async ({ accountKey, forceFullRefresh }, { dispatch, getState }) => {
        const account = selectAccountByKey(getState(), accountKey);

        if (!account || account.failed || account.accountType === 'placeholder') return;

        if (!isTrezorConnectBackendType(account.backendType)) return; // skip unsupported backend type

        // trezor/blockbook#1639: declare our local pending txs so blockbook reports the right
        // pending nonce and serves them in history. undefined for non-EVM / nothing pending — the
        // field is then omitted.
        const privatePending = selectEvmPrivatePendingHint(getState(), account.key);

        // first basic check, traffic optimization
        // basic check returns only small amount of data without full transaction history
        const tokenAccountsPubKeys =
            account.networkType === 'solana'
                ? account.tokens?.flatMap(t => t.accounts ?? []).map(a => a.publicKey)
                : undefined;
        const stellarContractTokens =
            account.networkType === 'stellar'
                ? selectStellarContractTokens(getState(), account.key)
                : undefined;
        const gap =
            account.networkType === 'bitcoin'
                ? selectGapLimit(getState(), account.symbol)
                : undefined;

        // When staking preparation detects a balance change, fetch the full account directly.
        const basic = forceFullRefresh
            ? undefined
            : await TrezorBlockchain.getAccountInfo({
                  coin: asCoinSymbol(account.symbol),
                  identity: tryGetAccountIdentity(account),
                  descriptor: account.descriptor,
                  details: getRefreshDetails(account),
                  tokenAccountsPubKeys,
                  stellarContractTokens,
                  protocols: account.networkType === 'ethereum' ? ['erc4626'] : undefined,
                  privatePending,
                  gap,
              });

        if (basic && !basic.success) return;

        const accountTransactions = selectTransactions(getState());
        const accountTxs = getAccountTransactions(account.key, accountTransactions);

        // stop here if account is not outdated and there are no pending transactions

        if (
            basic?.success &&
            !isAccountOutdated(account, basic.payload) &&
            !accountTxs.some(isPending)
        ) {
            // refreshed, nothing changed - restart the throttle window (old code bumped account.ts)
            dispatch(accountRefreshed(accountKey));

            return;
        }

        // we need to fetch at least the number of unconfirmed txs
        const pageSize =
            (account.history.unconfirmed || 0) > getTxsPerPage(account.networkType)
                ? account.history.unconfirmed
                : getTxsPerPage(account.networkType);

        const response = await TrezorBlockchain.getAccountInfo({
            coin: asCoinSymbol(account.symbol),
            identity: tryGetAccountIdentity(account),
            descriptor: account.descriptor,
            details: 'txs',
            page: 1, // useful for every network except ripple and stellar
            pageSize,
            stellarContractTokens,
            protocols: account.networkType === 'ethereum' ? ['erc4626'] : undefined,
            privatePending,
            gap:
                account.networkType === 'bitcoin'
                    ? selectGapLimit(getState(), account.symbol)
                    : undefined,
        });

        if (response.success) {
            const { payload } = response;
            const blockHeight = selectBlockchainHeightBySymbol(getState(), account.symbol);

            const analyze = analyzeTransactions(payload.history.transactions || [], accountTxs, {
                blockHeight,
            });

            if (analyze.remove.length > 0) {
                dispatch(transactionsActions.removeTransaction({ account, txs: analyze.remove }));
            }
            if (analyze.add.length > 0) {
                // Blockbook returns empty tokens for pending contract calls. Copy them
                // from our fake tx (identified by `deadline`) so RBF on this pending tx still
                // has token + amount.
                const enrichedAdd = analyze.add.map(freshTx => {
                    if ((freshTx.tokens?.length ?? 0) > 0) return freshTx;
                    const fakeMatch = accountTxs.find(
                        t =>
                            t?.txid === freshTx.txid &&
                            'deadline' in t &&
                            (t.tokens?.length ?? 0) > 0,
                    );

                    return fakeMatch ? { ...freshTx, tokens: fakeMatch.tokens } : freshTx;
                });

                dispatch(
                    transactionsActions.addTransaction({
                        transactions: enrichedAdd.reverse(),
                        account,
                    }),
                );
            }

            const devices = selectDevices(getState());
            const accountDevice = findAccountDevice(account, devices);
            analyze.newTransactions.forEach(tx => {
                if (
                    selectIsEarnTransactionConfirmationNotified(getState(), {
                        descriptor: account.descriptor,
                        symbol: account.symbol,
                        txid: tx.txid,
                    })
                )
                    return;

                const token = tx.tokens?.[0];

                const amount = token
                    ? subunitsToUnits({
                          value: asAmountSubunit(new BigNumber(token.amount ?? '0')),
                          decimals: token.decimals,
                      }).toString()
                    : formatNetworkAmount(tx.amount, account.symbol);

                dispatch(
                    notificationsActions.addEvent({
                        type: 'tx-confirmed',
                        amount,
                        token,
                        device: accountDevice,
                        descriptor: account.descriptor,
                        symbol: account.symbol,
                        txid: tx.txid,
                    }),
                );
            });

            // add custom tokens into the account.tokens
            const customTokens = await fetchAccountTokens(account, payload.tokens);
            payload.tokens =
                customTokens.length > 0
                    ? (payload.tokens || []).concat(customTokens)
                    : payload.tokens;

            if (
                analyze.remove.length > 0 ||
                analyze.add.length > 0 ||
                isAccountOutdated(account, payload) ||
                customTokens.length > 0
            ) {
                // updateAccount restarts the throttle window via the accountsRefreshTime slice
                // (mirrors old account.ts)
                dispatch(accountsActions.updateAccount(account, payload));
                dispatch(reportAccountInfoThunk(account.key));
            } else {
                // refreshed, nothing changed - restart the throttle window directly
                dispatch(accountRefreshed(accountKey));
            }

            dispatch(reportWalletBalanceThunk());
        }
    },
);
