import { type TickerId } from '@suite-common/wallet-types';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { createMockDeps } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type FiatRatesFetcherDeps, createFiatRatesFetcher } from './createFiatRatesFetcher';

const BTC = asNetworkSymbol('btc');
const ETH = asNetworkSymbol('eth');
const LTC = asNetworkSymbol('ltc');
const XRP = asNetworkSymbol('xrp');
const ADA = asNetworkSymbol('ada');
const USD = 'usd' as BaseCurrencyCode;
const EUR = 'eur' as BaseCurrencyCode;

const createDeps = (overrides: Partial<FiatRatesFetcherDeps> = {}) =>
    createMockDeps<FiatRatesFetcherDeps>({
        updateFiatRates: () => Promise.resolve(),
        ...overrides,
    });

describe('createFiatRatesFetcher', () => {
    it('does nothing when there are no tickers', async () => {
        const deps = createDeps();
        const fetcher = createFiatRatesFetcher(deps);

        await fetcher.fetchTickers({ tickers: [], localCurrency: USD, rateType: 'current' });

        expect(deps.updateFiatRates).not.toHaveBeenCalled();
    });

    it('requests tickers in sequential chunks of 4', async () => {
        const tickers: TickerId[] = [
            { symbol: BTC },
            { symbol: ETH },
            { symbol: LTC },
            { symbol: XRP },
            { symbol: ADA },
        ];
        const deps = createDeps();
        const fetcher = createFiatRatesFetcher(deps);

        await fetcher.fetchTickers({ tickers, localCurrency: USD, rateType: 'current' });

        expect(deps.updateFiatRates).toHaveBeenCalledTimes(2);
        expect(deps.updateFiatRates).toHaveBeenNthCalledWith(
            1,
            expect.objectContaining({
                tickers: [{ symbol: BTC }, { symbol: ETH }, { symbol: LTC }, { symbol: XRP }],
                baseCurrencyCode: USD,
                rateType: 'current',
            }),
        );
        expect(deps.updateFiatRates).toHaveBeenNthCalledWith(
            2,
            expect.objectContaining({
                tickers: [{ symbol: ADA }],
                baseCurrencyCode: USD,
                rateType: 'current',
            }),
        );
    });

    it('deduplicates concurrent requests for the same key while allowing distinct currencies and rate types', async () => {
        const resolvers: Array<() => void> = [];
        const deps = createDeps({
            updateFiatRates: () =>
                new Promise<void>(resolve => {
                    resolvers.push(resolve);
                }),
        });
        const fetcher = createFiatRatesFetcher(deps);

        const first = fetcher.fetchTickers({
            tickers: [{ symbol: ETH }],
            localCurrency: USD,
            rateType: 'current',
        });
        const duplicate = fetcher.fetchTickers({
            tickers: [{ symbol: ETH }],
            localCurrency: USD,
            rateType: 'current',
        });
        const differentCurrency = fetcher.fetchTickers({
            tickers: [{ symbol: ETH }],
            localCurrency: EUR,
            rateType: 'current',
        });
        const differentRateType = fetcher.fetchTickers({
            tickers: [{ symbol: ETH }],
            localCurrency: USD,
            rateType: 'lastWeek',
        });

        expect(deps.updateFiatRates).toHaveBeenCalledTimes(3);

        resolvers.forEach(resolve => resolve());
        await Promise.all([first, duplicate, differentCurrency, differentRateType]);
    });

    it('catches batch rejections, continues remaining batches, and releases failed keys for retry', async () => {
        let shouldFailFirstBatch = true;
        const tickers: TickerId[] = [
            { symbol: BTC },
            { symbol: ETH },
            { symbol: LTC },
            { symbol: XRP },
            { symbol: ADA },
        ];
        const deps = createDeps({
            updateFiatRates: ({ tickers: batch }) => {
                if (shouldFailFirstBatch && batch.some(t => t.symbol === BTC)) {
                    shouldFailFirstBatch = false;

                    return Promise.reject(new Error('network error'));
                }

                return Promise.resolve();
            },
        });
        const fetcher = createFiatRatesFetcher(deps);

        await expect(
            fetcher.fetchTickers({ tickers, localCurrency: USD, rateType: 'current' }),
        ).resolves.toBeUndefined();

        expect(deps.updateFiatRates).toHaveBeenCalledTimes(2);
        expect(deps.updateFiatRates).toHaveBeenNthCalledWith(
            2,
            expect.objectContaining({ tickers: [{ symbol: ADA }] }),
        );

        await fetcher.fetchTickers({ tickers, localCurrency: USD, rateType: 'current' });

        expect(deps.updateFiatRates).toHaveBeenCalledTimes(4);
    });
});
