import { type CryptoId } from 'invity-api';

import { type Timestamp } from '@suite-common/wallet-types';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { useExchangeFiatDeviation } from './useExchangeFiatDeviation';
import {
    createTestStateWithWalletSettings,
    renderHookWithTradingStore,
} from '../test-utils/testUtils';

const btcSymbol = asNetworkSymbol('btc');
const ethSymbol = asNetworkSymbol('eth');

type RenderProps = {
    sendAmount: string;
    receiveAmount: string;
    fiatCurrency?: BaseCurrencyCode;
    rate?: number;
};

const renderUseExchangeFiatDeviation = ({
    sendAmount,
    receiveAmount,
    fiatCurrency = 'usd',
    rate = 1,
}: RenderProps) => {
    const createRate = (symbol: NetworkSymbol) => ({
        rate,
        usdRate: rate,
        lastTickerTimestamp: 1000000 as Timestamp,
        lastSuccessfulFetchTimestamp: 1000000 as Timestamp,
        isLoading: false,
        error: null,
        ticker: { symbol },
    });

    return renderHookWithTradingStore(
        () =>
            useExchangeFiatDeviation({
                sendCryptoId: 'bitcoin' as CryptoId,
                sendAmount,
                receiveCryptoId: 'ethereum' as CryptoId,
                receiveAmount,
                fiatCurrency,
            }),
        {
            preloadedState: createTestStateWithWalletSettings({
                fiat: {
                    current: {
                        [getFiatRateKey(btcSymbol, fiatCurrency)]: createRate(btcSymbol),
                        [getFiatRateKey(ethSymbol, fiatCurrency)]: createRate(ethSymbol),
                    },
                    lastWeek: {},
                    historic: {},
                },
            }),
        },
    );
};

describe('useExchangeFiatDeviation', () => {
    it.each([
        ['no threshold flags when below threshold', '1000', '980', 0.02, false, false],
        ['the first threshold at 10%', '1000', '900', 0.1, true, false],
        ['both thresholds at 20%', '1000', '800', 0.2, true, true],
        ['the whole send value when nothing is received', '1000', '0', 1, true, true],
    ])(
        'reports %s',
        (_, sendAmount, receiveAmount, deviation, exceedsThreshold, exceedsHighThreshold) => {
            const { result } = renderUseExchangeFiatDeviation({ sendAmount, receiveAmount });

            expect(result.current).toEqual({ deviation, exceedsThreshold, exceedsHighThreshold });
        },
    );

    it.each([
        ['$300 to $120', '300', '120', true],
        ['$1,200 to $520', '1200', '520', true],
        ['$1,500 to $1,490', '1500', '1490', false],
        ['$9,000 to $6,000', '9000', '6000', true],
    ])(
        'compares %s with bitcoin at $100,000 as the base currency',
        (_, sendAmount, receiveAmount, isWarningExpected) => {
            const { result } = renderUseExchangeFiatDeviation({
                sendAmount,
                receiveAmount,
                fiatCurrency: 'btc',
                rate: 0.00001,
            });

            expect(result.current).toMatchObject({
                exceedsThreshold: isWarningExpected,
                exceedsHighThreshold: isWarningExpected,
            });
        },
    );

    it.each([
        ['0', '980'],
        ['-1', '980'],
        ['1000', '-1'],
        ['Infinity', '980'],
        ['1000', 'Infinity'],
    ])('returns null for invalid values (%s to %s)', (sendAmount, receiveAmount) => {
        const { result } = renderUseExchangeFiatDeviation({ sendAmount, receiveAmount });

        expect(result.current).toBeNull();
    });

    it('returns null when fiat values are missing', () => {
        const { result } = renderUseExchangeFiatDeviation({
            sendAmount: '1000',
            receiveAmount: '980',
            rate: 0,
        });

        expect(result.current).toBeNull();
    });
});
