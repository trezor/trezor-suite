import { asTimestamp } from '@suite-common/wallet-types';
import { getFiatRateKey, roundTimestampToNearestPastHour } from '@suite-common/wallet-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { createFlowFiatLookup } from './monthlyFlowRates';

const BTC = asNetworkSymbol('btc');
const ETH = asNetworkSymbol('eth');
const BLOCK_TIME = 1_780_000_000;
const BTC_KEY = getFiatRateKey(BTC, 'usd');

const getFiatValue = createFlowFiatLookup({
    historicRates: {
        [BTC_KEY]: { [roundTimestampToNearestPastHour(asTimestamp(BLOCK_TIME))]: 90_000 },
    },
    currentRates: { [BTC_KEY]: { rate: 100_000 } },
    baseCurrencyCode: 'usd',
});

describe(createFlowFiatLookup.name, () => {
    it('values an amount at the rate of the time of its transaction', () => {
        expect(getFiatValue({ networkSymbol: BTC, amount: '0.5' }, BLOCK_TIME)?.toNumber()).toBe(
            45_000,
        );
    });

    it('falls back to the rate of today when it has none for that time', () => {
        expect(
            getFiatValue({ networkSymbol: BTC, amount: '0.5' }, BLOCK_TIME - 86_400)?.toNumber(),
        ).toBe(50_000);
    });

    it('values a pending transaction at the rate of today', () => {
        expect(getFiatValue({ networkSymbol: BTC, amount: '2' }, undefined)?.toNumber()).toBe(
            200_000,
        );
    });

    it('has no value for an asset without a rate', () => {
        expect(getFiatValue({ networkSymbol: ETH, amount: '1' }, BLOCK_TIME)).toBeUndefined();
    });
});
