import { mock } from '@trezor/dependency-injection';

import { type FiatRatesCoordinator } from '../src/fiat-rates/createFiatRatesCompositionRoot';

export const mockFiatRatesCoordinator = (
    overrides: Partial<FiatRatesCoordinator> = {},
): FiatRatesCoordinator => ({
    requestAccountRates: mock<FiatRatesCoordinator['requestAccountRates']>(() => Promise.resolve()),
    requestWalletRates: mock<FiatRatesCoordinator['requestWalletRates']>(() => Promise.resolve()),
    ...overrides,
});
