import { mock } from '@trezor/dependency-injection';

import { type FiatRatesCoordinator } from '../src/fiat-rates/createFiatRatesCoordinator';

export const mockFiatRatesCoordinator = (
    overrides: Partial<FiatRatesCoordinator> = {},
): FiatRatesCoordinator => ({
    requestWalletRates: mock<FiatRatesCoordinator['requestWalletRates']>(() => Promise.resolve()),
    ...overrides,
});
