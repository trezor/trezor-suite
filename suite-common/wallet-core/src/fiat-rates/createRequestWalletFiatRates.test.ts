import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { asGetter, createMockDeps } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type RequestWalletFiatRatesDeps,
    createRequestWalletFiatRates,
} from './createRequestWalletFiatRates';

const ETH = asNetworkSymbol('eth');
const USD = 'usd' as BaseCurrencyCode;
const EUR = 'eur' as BaseCurrencyCode;

const createDeps = (overrides: Partial<RequestWalletFiatRatesDeps> = {}) => {
    const { defaultRateTypes = ['current'], ...rest } = overrides;

    return {
        ...createMockDeps<Omit<RequestWalletFiatRatesDeps, 'defaultRateTypes'>>({
            fiatRatesFetcher: { fetchTickers: () => Promise.resolve() },
            getBaseCurrency: asGetter(() => USD),
            getTickersToBeUpdated: asGetter(() => [{ symbol: ETH }]),
            ...rest,
        }),
        // createMockDeps recursively converts arrays to plain objects.
        defaultRateTypes,
    };
};

describe('createRequestWalletFiatRates', () => {
    it('fetches wallet tickers for the given rate type', async () => {
        const deps = createDeps({ defaultRateTypes: ['current', 'lastWeek'] });

        await createRequestWalletFiatRates(deps)({ rateType: 'lastWeek' });

        expect(deps.fiatRatesFetcher.fetchTickers).toHaveBeenCalledTimes(1);
        expect(deps.fiatRatesFetcher.fetchTickers).toHaveBeenCalledWith({
            tickers: [{ symbol: ETH }],
            localCurrency: USD,
            rateType: 'lastWeek',
        });
    });

    it('fetches every defaultRateType when rateType is omitted', async () => {
        const deps = createDeps({ defaultRateTypes: ['current', 'lastWeek'] });

        await createRequestWalletFiatRates(deps)();

        expect(deps.fiatRatesFetcher.fetchTickers).toHaveBeenCalledTimes(2);
        expect(deps.fiatRatesFetcher.fetchTickers).toHaveBeenCalledWith({
            tickers: [{ symbol: ETH }],
            localCurrency: USD,
            rateType: 'current',
        });
        expect(deps.fiatRatesFetcher.fetchTickers).toHaveBeenCalledWith({
            tickers: [{ symbol: ETH }],
            localCurrency: USD,
            rateType: 'lastWeek',
        });
    });

    it('uses the given localCurrency over the base currency', async () => {
        const deps = createDeps();

        await createRequestWalletFiatRates(deps)({ localCurrency: EUR });

        expect(deps.getTickersToBeUpdated).toHaveBeenCalledWith(expect.any(Number), EUR, 'current');
        expect(deps.fiatRatesFetcher.fetchTickers).toHaveBeenCalledWith({
            tickers: [{ symbol: ETH }],
            localCurrency: EUR,
            rateType: 'current',
        });
    });
});
