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

const waitForChain = () => new Promise(resolve => setTimeout(resolve, 0));

describe('createFiatRatesCoordinator', () => {
    it('does nothing when no tickers need updating', async () => {
        const deps = createMockDeps<FiatRatesCoordinatorDeps>({
            getTickersToBeUpdated: asGetter(() => []),
            updateFiatRates: () => Promise.resolve(),
        });
        const coordinator = createFiatRatesCoordinator(deps);

        coordinator.requestWalletRates({ localCurrency: USD, rateType: 'current' });
        await waitForChain();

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
        const deps = createMockDeps<FiatRatesCoordinatorDeps>({
            getTickersToBeUpdated: asGetter(
                (
                    _currentTimestamp: Timestamp,
                    _localCurrency: BaseCurrencyCode,
                    _rateType: RateTypeWithoutHistoric,
                ) => tickers,
            ),
            updateFiatRates: () => Promise.resolve(),
        });
        const coordinator = createFiatRatesCoordinator(deps);

        coordinator.requestWalletRates({ localCurrency: USD, rateType: 'current' });
        await waitForChain();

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
});
