import { type RequestAccountFiatRates } from './createRequestAccountFiatRates';
import { type RequestWalletFiatRates } from './createRequestWalletFiatRates';

export type FiatRatesCoordinator = {
    requestAccountRates: RequestAccountFiatRates;
    requestWalletRates: RequestWalletFiatRates;
};

export type FiatRatesCoordinatorDep = {
    fiatRatesCoordinator: FiatRatesCoordinator;
};
