import { type ThunkDispatch, type UnknownAction } from '@reduxjs/toolkit';

import { type RateTypeWithoutHistoric } from '@suite-common/wallet-types';
import { toGetter } from '@trezor/dependency-injection';

import { createFiatRatesFetcher } from './createFiatRatesFetcher';
import { createRequestAccountFiatRates } from './createRequestAccountFiatRates';
import { createRequestWalletFiatRates } from './createRequestWalletFiatRates';
import {
    type FiatRatesCoordinator,
    type FiatRatesCoordinatorDep,
} from './fiatRatesCoordinatorTypes';
import { selectAccountTickersToBeUpdated, selectTickersToBeUpdated } from './fiatRatesSelectors';
import { type UpdateFiatRatesThunkState, updateFiatRatesThunk } from './fiatRatesThunks';
import { type FiatRatesRootState } from './fiatRatesTypes';
import { type AccountsRootState } from '../accounts/accountsReducer';
import {
    type WalletSettingsRootState,
    selectBaseCurrency,
} from '../settings/walletSettingsReducer';

type FiatRatesCoordinatorState = FiatRatesRootState &
    AccountsRootState &
    WalletSettingsRootState &
    UpdateFiatRatesThunkState;

export type FiatRatesCoordinatorDeps = {
    defaultRateTypes: readonly RateTypeWithoutHistoric[];
    dispatch: ThunkDispatch<UpdateFiatRatesThunkState, Record<never, never>, UnknownAction>;
    getState: () => FiatRatesCoordinatorState;
};

export const createFiatRatesCoordinator = (
    deps: FiatRatesCoordinatorDeps,
): FiatRatesCoordinator => {
    // One fetcher shared by both requesters, so account and wallet triggers dedupe in-flight keys.
    const fiatRatesFetcher = createFiatRatesFetcher({
        updateFiatRates: async params => {
            await deps.dispatch(updateFiatRatesThunk(params)).unwrap();
        },
    });
    const getBaseCurrency = toGetter(deps.getState, selectBaseCurrency);

    return {
        requestAccountRates: createRequestAccountFiatRates({
            fiatRatesFetcher,
            defaultRateTypes: deps.defaultRateTypes,
            getBaseCurrency,
            getAccountTickersToBeUpdated: toGetter(deps.getState, selectAccountTickersToBeUpdated),
        }),
        requestWalletRates: createRequestWalletFiatRates({
            fiatRatesFetcher,
            defaultRateTypes: deps.defaultRateTypes,
            getBaseCurrency,
            getTickersToBeUpdated: toGetter(deps.getState, selectTickersToBeUpdated),
        }),
    };
};

export const injectFiatRatesCoordinator = (services: any): FiatRatesCoordinatorDep => ({
    fiatRatesCoordinator: services.fiatRatesCoordinator,
});
