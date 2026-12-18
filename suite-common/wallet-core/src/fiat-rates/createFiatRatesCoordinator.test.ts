import {
    type RateTypeWithoutHistoric,
    type TickerId,
    type Timestamp,
} from '@suite-common/wallet-types';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { asGetter, createMockDeps } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type FiatRatesCoordinatorDeps,
    createFiatRatesCoordinator,
} from './createFiatRatesCoordinator';

const BTC = asNetworkSymbol('btc');
const ETH = asNetworkSymbol('eth');
const LTC = asNetworkSymbol('ltc');
const XRP = asNetworkSymbol('xrp');
const ADA = asNetworkSymbol('ada');
const USD = 'usd' as BaseCurrencyCode;
const EUR = 'eur' as BaseCurrencyCode;

const createDeps = (overrides: Partial<FiatRatesCoordinatorDeps> = {}) => {
    const { defaultRateTypes = ['current'], ...rest } = overrides;

    return {
        ...createMockDeps<FiatRatesCoordinatorDeps>({
            defaultRateTypes,
            getTickersToBeUpdated: asGetter(() => []),
            updateFiatRates: () => Promise.resolve(),
            ...rest,
        }),
        // createMockDeps recursively converts arrays to plain objects.
        defaultRateTypes,
    };
};

describe('createFiatRatesCoordinator', () => {
    it('does nothing when no tickers need updating', async () => {
        const deps = createDeps();
        const coordinator = createFiatRatesCoordinator(deps);

        await coordinator.requestWalletRates({ localCurrency: USD, rateType: 'current' });

        expect(deps.updateFiatRates).not.toHaveBeenCalled();
    });

    it('requests all configured defaultRateTypes when rateType is omitted', async () => {
        const deps = createDeps({
            defaultRateTypes: ['current', 'lastWeek'],
            getTickersToBeUpdated: asGetter(() => [{ symbol: ETH }]),
        });
        const coordinator = createFiatRatesCoordinator(deps);

        await coordinator.requestWalletRates({ localCurrency: USD });

        expect(deps.updateFiatRates).toHaveBeenCalledTimes(2);
        expect(deps.updateFiatRates).toHaveBeenCalledWith(
            expect.objectContaining({ tickers: [{ symbol: ETH }], rateType: 'current' }),
        );
        expect(deps.updateFiatRates).toHaveBeenCalledWith(
            expect.objectContaining({ tickers: [{ symbol: ETH }], rateType: 'lastWeek' }),
        );
    });

    it('requests only current when defaultRateTypes is ["current"] and rateType is omitted', async () => {
        const deps = createDeps({
            getTickersToBeUpdated: asGetter(() => [{ symbol: ETH }]),
        });
        const coordinator = createFiatRatesCoordinator(deps);

        await coordinator.requestWalletRates({ localCurrency: USD });

        expect(deps.updateFiatRates).toHaveBeenCalledTimes(1);
        expect(deps.updateFiatRates).toHaveBeenCalledWith(
            expect.objectContaining({ tickers: [{ symbol: ETH }], rateType: 'current' }),
        );
    });

    it('requests tickers in sequential chunks of 4', async () => {
        const tickers: TickerId[] = [
            { symbol: BTC },
            { symbol: ETH },
            { symbol: LTC },
            { symbol: XRP },
            { symbol: ADA },
        ];
        const deps = createDeps({
            getTickersToBeUpdated: asGetter(
                (
                    _currentTimestamp: Timestamp,
                    _localCurrency: BaseCurrencyCode,
                    _rateType: RateTypeWithoutHistoric,
                ) => tickers,
            ),
        });
        const coordinator = createFiatRatesCoordinator(deps);

        await coordinator.requestWalletRates({ localCurrency: USD, rateType: 'current' });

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
            defaultRateTypes: ['current', 'lastWeek'],
            getTickersToBeUpdated: asGetter(() => [{ symbol: ETH }]),
            updateFiatRates: () =>
                new Promise<void>(resolve => {
                    resolvers.push(resolve);
                }),
        });
        const coordinator = createFiatRatesCoordinator(deps);

        const first = coordinator.requestWalletRates({ localCurrency: USD, rateType: 'current' });
        const duplicate = coordinator.requestWalletRates({
            localCurrency: USD,
            rateType: 'current',
        });
        const differentCurrency = coordinator.requestWalletRates({
            localCurrency: EUR,
            rateType: 'current',
        });
        const differentRateType = coordinator.requestWalletRates({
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
            getTickersToBeUpdated: asGetter(() => tickers),
            updateFiatRates: ({ tickers: batch }) => {
                if (shouldFailFirstBatch && batch.some(t => t.symbol === BTC)) {
                    shouldFailFirstBatch = false;

                    return Promise.reject(new Error('network error'));
                }

                return Promise.resolve();
            },
        });
        const coordinator = createFiatRatesCoordinator(deps);

        await expect(
            coordinator.requestWalletRates({ localCurrency: USD, rateType: 'current' }),
        ).resolves.toBeUndefined();

        expect(deps.updateFiatRates).toHaveBeenCalledTimes(2);
        expect(deps.updateFiatRates).toHaveBeenNthCalledWith(
            2,
            expect.objectContaining({ tickers: [{ symbol: ADA }] }),
        );

        await coordinator.requestWalletRates({ localCurrency: USD, rateType: 'current' });

        expect(deps.updateFiatRates).toHaveBeenCalledTimes(4);
    });
});
