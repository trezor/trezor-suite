import { type UnknownAction, isAnyOf } from '@reduxjs/toolkit';

import { DefinitionType, getTokenDefinitionThunk } from '@suite-common/token-definitions';
import { isNative } from '@trezor/env-utils';
import { type WithServices, createMiddlewareWithExtraDeps } from '@trezor/redux-utils';

import { type FiatRatesCoordinatorDep } from './createFiatRatesCompositionRoot';
import { updateMissingTxFiatRatesThunk, updateTxsFiatRatesThunk } from './fiatRatesThunks';
import { accountsActions } from '../accounts/accountsActions';
import { blockchainActions } from '../blockchain/blockchainActions';
import { updateDiscoveryMatcher } from '../discovery/discoveryStateThunks';
import { hasDiscoveryEnded } from '../discovery/discoveryUtils';
import { setBaseCurrency } from '../settings/walletSettingsActions';
import {
    type WalletSettingsRootState,
    selectBaseCurrency,
} from '../settings/walletSettingsReducer';
import { transactionsActions } from '../transactions/transactionsActions';
import { fetchAllTransactionsForAccountThunk } from '../transactions/transactionsThunks';

export type FiatRatesMiddlewareDeps = WithServices<FiatRatesCoordinatorDep>;

type FiatRatesMiddlewareState = WalletSettingsRootState;

export const prepareFiatRatesMiddleware = createMiddlewareWithExtraDeps<
    FiatRatesMiddlewareDeps,
    UnknownAction,
    FiatRatesMiddlewareState
>((action, { dispatch, extra, next, getState }) => {
    next(action); //next must be at the beginning, othervise tickers are not going to be updated and fiat rates wont fetch (the user will have to wait for 1m timeout)

    if (isAnyOf(accountsActions.updateAccount, accountsActions.createAccount)(action)) {
        extra.services.fiatRatesCoordinator.requestAccountRates({
            account: action.payload.account,
            localCurrency: selectBaseCurrency(getState()),
        });
    }

    if (
        transactionsActions.addTransaction.match(action) &&
        // On mobile we fetch txs fiat rates on demand, for example when user opens tx details
        !isNative()
    ) {
        // fetch historical rates for each added transaction
        const { account, transactions } = action.payload;
        dispatch(
            updateTxsFiatRatesThunk({
                accountKey: account.key,
                txs: transactions,
                baseCurrencyCode: selectBaseCurrency(getState()),
            }),
        );
    }

    if (
        isAnyOf(
            fetchAllTransactionsForAccountThunk.fulfilled,
            fetchAllTransactionsForAccountThunk.rejected,
        )(action) &&
        // On mobile we fetch txs fiat rates on demand, for example when user opens tx details
        !isNative()
    ) {
        // Fiat rates are fetched for transaction when the transaction is added (see above).
        // This is a fallback mechanism for cases when only fiat rates are missing.
        // It is happening in suite-native because it does not have fiat rates persisted.
        // But it can happen on desktop as well if fiat rates fetch fails for whatever reason.
        dispatch(updateMissingTxFiatRatesThunk({ localCurrency: selectBaseCurrency(getState()) }));
    }

    if (setBaseCurrency.match(action)) {
        const { localCurrency } = action.payload;
        extra.services.fiatRatesCoordinator.requestWalletRates({ localCurrency });
        if (!isNative()) {
            dispatch(updateMissingTxFiatRatesThunk({ localCurrency }));
        }
    }

    if (
        blockchainActions.connected.match(action) ||
        (updateDiscoveryMatcher.match(action) && hasDiscoveryEnded(action.payload.status)) ||
        (getTokenDefinitionThunk.fulfilled.match(action) &&
            action.meta.arg.type === DefinitionType.COIN)
    ) {
        extra.services.fiatRatesCoordinator.requestWalletRates({
            localCurrency: selectBaseCurrency(getState()),
        });
    }

    return action;
});
