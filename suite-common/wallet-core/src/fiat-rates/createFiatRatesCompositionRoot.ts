import { type ThunkDispatch, type UnknownAction } from '@reduxjs/toolkit';

import { type RateTypeWithoutHistoric } from '@suite-common/wallet-types';
import { toGetter } from '@trezor/dependency-injection';

import { createFiatRatesFetcher } from './createFiatRatesFetcher';
import {
    type RequestAccountFiatRates,
    createRequestAccountFiatRates,
} from './createRequestAccountFiatRates';
import {
    type RequestWalletFiatRates,
    createRequestWalletFiatRates,
} from './createRequestWalletFiatRates';
import { selectAccountTickersToBeUpdated, selectTickersToBeUpdated } from './fiatRatesSelectors';
import { type UpdateFiatRatesThunkState, updateFiatRatesThunk } from './fiatRatesThunks';
import { type FiatRatesRootState } from './fiatRatesTypes';
import { type AccountsRootState } from '../accounts/accountsReducer';

export type FiatRatesCoordinator = {
    requestAccountRates: RequestAccountFiatRates;
    requestWalletRates: RequestWalletFiatRates;
};

export type FiatRatesCoordinatorDep = {
    fiatRatesCoordinator: FiatRatesCoordinator;
};

type FiatRatesCompositionRootState = FiatRatesRootState &
    AccountsRootState &
    UpdateFiatRatesThunkState;

export type FiatRatesCompositionRootDeps = {
    defaultRateTypes: readonly RateTypeWithoutHistoric[];
    dispatch: ThunkDispatch<UpdateFiatRatesThunkState, Record<never, never>, UnknownAction>;
    getState: () => FiatRatesCompositionRootState;
};

export const createFiatRatesCompositionRoot = (
    deps: FiatRatesCompositionRootDeps,
): FiatRatesCoordinator => {
    // One fetcher shared by both requesters, so account and wallet triggers dedupe in-flight keys.
    const fiatRatesFetcher = createFiatRatesFetcher({
        updateFiatRates: async params => {
            await deps.dispatch(updateFiatRatesThunk(params)).unwrap();
        },
    });

    return {
        requestAccountRates: createRequestAccountFiatRates({
            fiatRatesFetcher,
            defaultRateTypes: deps.defaultRateTypes,
            getAccountTickersToBeUpdated: toGetter(deps.getState, selectAccountTickersToBeUpdated),
        }),
        requestWalletRates: createRequestWalletFiatRates({
            fiatRatesFetcher,
            defaultRateTypes: deps.defaultRateTypes,
            getTickersToBeUpdated: toGetter(deps.getState, selectTickersToBeUpdated),
        }),
    };
};
