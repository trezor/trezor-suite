import { type SuiteLifecycleRootState, selectIsSuiteOnline } from '@suite/suite-lifecycle';
import { notificationsActions } from '@suite-common/toast-notifications';
import { getNetwork } from '@suite-common/wallet-config';
import {
    type AccountsRefreshTimeRootState,
    type FetchAndUpdateAccountThunkDeps,
    type FetchAndUpdateAccountThunkState,
    type FetchFiatRatesThunkState,
    type WalletSettingsRootState,
    fetchAndUpdateAccountThunk,
    fetchFiatRatesThunk,
    selectAccountByKey,
    selectAccountRefreshTime,
    selectBaseCurrency,
} from '@suite-common/wallet-core';
import { isTrezorConnectBackendType } from '@suite-common/wallet-utils';
import { createThunk } from '@trezor/redux-utils';
import { exhaustive } from '@trezor/type-utils';

import { type RefreshableAccount, runRefresh } from './refreshUtils';
import {
    type MultichainAccountsRootState,
    selectMultichainAccounts,
} from '../multichainAccounts/multichainAccountSelectors';
import {
    type NorthStarRootState,
    northStarActions,
    selectIsRefreshing,
} from '../state/northStarSlice';

const ACTION_PREFIX = '@suite/north-star/refresh';

type RefreshBalancesThunkState = AccountsRefreshTimeRootState &
    FetchAndUpdateAccountThunkState &
    FetchFiatRatesThunkState &
    MultichainAccountsRootState &
    NorthStarRootState &
    SuiteLifecycleRootState &
    WalletSettingsRootState;

type RefreshBalancesThunkDeps = FetchAndUpdateAccountThunkDeps;

/**
 * Asks for new balances and transactions of every listed account, and for new current and
 * last-week prices. Existing numbers stay on screen while it runs: nothing is cleared first.
 */
export const refreshBalancesThunk = createThunk<
    void,
    void,
    { state: RefreshBalancesThunkState; extra: RefreshBalancesThunkDeps }
>(`${ACTION_PREFIX}/refreshBalances`, async (_, { dispatch, getState }) => {
    const accounts = selectMultichainAccounts(getState())
        .flatMap(({ accountKeys }) => accountKeys)
        .flatMap((accountKey): RefreshableAccount[] => {
            const account = selectAccountByKey(getState(), accountKey);

            // Accounts on a backend the sync does not serve are left as they are, not failed.
            return account && isTrezorConnectBackendType(account.backendType)
                ? [{ accountKey, networkSymbol: account.symbol }]
                : [];
        });

    const outcome = await runRefresh({
        accounts,
        refreshAccount: async ({ accountKey }) => {
            const requestedAt = Date.now();

            await dispatch(fetchAndUpdateAccountThunk({ accountKey }));

            // The sync reports nothing back. Every successful one stamps the account's refresh
            // time, changed or not, so a stamp from before the request means it did not get through.
            return (selectAccountRefreshTime(getState(), accountKey) ?? 0) >= requestedAt;
        },
        getIsRefreshing: () => selectIsRefreshing(getState()),
        setIsRefreshing: isRefreshing => {
            dispatch(northStarActions.setIsRefreshing(isRefreshing));
        },
        isOnline: selectIsSuiteOnline(getState()) && navigator.onLine,
        refreshRates: () => {
            const localCurrency = selectBaseCurrency(getState());

            dispatch(fetchFiatRatesThunk({ rateType: 'current', localCurrency }));
            dispatch(fetchFiatRatesThunk({ rateType: 'lastWeek', localCurrency }));
        },
        now: () => Date.now(),
        wait: milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds)),
    });

    switch (outcome.status) {
        case 'already-running':
            return;
        case 'offline':
            dispatch(
                notificationsActions.addToast({
                    type: 'plain-message',
                    translationKey: 'TR_NS_REFRESH_OFFLINE',
                }),
            );

            return;
        case 'done':
            dispatch(
                notificationsActions.addToast(
                    outcome.failedNetworkSymbols.length === 0
                        ? { type: 'plain-message', translationKey: 'TR_NS_REFRESH_SUCCESS' }
                        : {
                              type: 'plain-message',
                              translationKey: 'TR_NS_REFRESH_PARTIAL',
                              values: {
                                  networks: outcome.failedNetworkSymbols
                                      .map(networkSymbol => getNetwork(networkSymbol).name)
                                      .join(', '),
                              },
                          },
                ),
            );

            return;
        default:
            return exhaustive(outcome);
    }
});
