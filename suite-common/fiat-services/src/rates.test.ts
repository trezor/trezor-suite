import { toTokenAddress } from '@suite-common/tokens';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import { asNetworkSymbol } from '@trezor/network-module-types';

import * as blockbookService from './blockbook';
import * as coingeckoService from './coingecko';
import { fetchCurrentFiatRates, fetchLastWeekFiatRates, getFiatRatesForTimestamps } from './rates';

jest.mock('@trezor/blockchain-core', () => ({
    TrezorBlockchain: { getCurrentFiatRates: jest.fn(), getFiatRatesForTimestamps: jest.fn() },
}));
jest.mock('./coingecko', () => ({
    fetchCurrentFiatRates: jest.fn(),
    getFiatRatesForTimestamps: jest.fn(),
}));
jest.mock('./blockbook', () => ({
    fetchCurrentFiatRates: jest.fn(),
    fetchLastWeekRates: jest.fn(),
    getFiatRatesForTimestamps: jest.fn(),
}));

const ETH = asNetworkSymbol('eth');
const BTC = asNetworkSymbol('btc');

const backendRates = jest.mocked(TrezorBlockchain.getCurrentFiatRates);
const backendTimestampRates = jest.mocked(TrezorBlockchain.getFiatRatesForTimestamps);
const coingeckoRates = jest.mocked(coingeckoService.fetchCurrentFiatRates);
const coingeckoTimestampRates = jest.mocked(coingeckoService.getFiatRatesForTimestamps);
const blockbookRates = jest.mocked(blockbookService.fetchCurrentFiatRates);
const blockbookLastWeekRates = jest.mocked(blockbookService.fetchLastWeekRates);
const blockbookTimestampRates = jest.mocked(blockbookService.getFiatRatesForTimestamps);

// Providers price bitcoin in bitcoin a little off one, e.g. CoinGecko's 0.99981.
const BTC_IN_BTC_PROVIDER_RATE = 0.99981;

beforeEach(() => jest.clearAllMocks());

describe('fetchCurrentFiatRates', () => {
    it('asks Blockbook for dollars next to the chosen currency', async () => {
        backendRates.mockResolvedValue({
            success: true,
            payload: { ts: 1, rates: { czk: 50000, usd: 2500 } },
        } as never);

        const result = await fetchCurrentFiatRates({
            ticker: { symbol: ETH },
            localCurrency: 'czk',
        });

        expect(backendRates).toHaveBeenCalledWith(
            expect.objectContaining({ currencies: ['czk', 'usd'] }),
        );
        expect(result).toMatchObject({ rate: 50000, usdRate: 2500 });
    });

    it('asks Blockbook for dollars once when they are the chosen currency', async () => {
        backendRates.mockResolvedValue({
            success: true,
            payload: { ts: 1, rates: { usd: 2500 } },
        } as never);

        const result = await fetchCurrentFiatRates({
            ticker: { symbol: ETH },
            localCurrency: 'usd',
        });

        expect(backendRates).toHaveBeenCalledWith(expect.objectContaining({ currencies: ['usd'] }));
        expect(result).toMatchObject({ rate: 2500, usdRate: 2500 });
    });

    it('answers with no rate at all where Blockbook does not know the dollars', async () => {
        backendRates.mockResolvedValue({
            success: true,
            payload: { ts: 1, rates: { eur: 2000, usd: -1 } },
        } as never);

        const result = await fetchCurrentFiatRates({
            ticker: { symbol: ETH },
            localCurrency: 'eur',
        });

        expect(result).toBeNull();
    });

    it('answers with no rate at all where CoinGecko lacks the chosen currency', async () => {
        coingeckoRates.mockResolvedValue({ ts: 1, rates: { usd: 2500 } });

        const result = await fetchCurrentFiatRates({
            ticker: { symbol: ETH },
            localCurrency: 'gbp',
            skipCache: true,
        });

        expect(result).toBeNull();
    });

    it('keeps a rate of zero: it is an answer, not a gap', async () => {
        backendRates.mockResolvedValue({
            success: true,
            payload: { ts: 1, rates: { czk: 0, usd: 0 } },
        } as never);

        const result = await fetchCurrentFiatRates({
            ticker: { symbol: ETH },
            localCurrency: 'czk',
        });

        expect(result).toMatchObject({ rate: 0, usdRate: 0 });
    });

    it('keeps the dollars CoinGecko always answers with', async () => {
        coingeckoRates.mockResolvedValue({ ts: 1, rates: { gbp: 1900, usd: 2500 } });

        const result = await fetchCurrentFiatRates({
            ticker: { symbol: ETH },
            localCurrency: 'gbp',
            skipCache: true,
        });

        expect(backendRates).not.toHaveBeenCalled();
        expect(result).toMatchObject({ rate: 1900, usdRate: 2500 });
    });

    it('keeps the dollars when Blockbook has no ticker and CoinGecko answers instead', async () => {
        backendRates.mockResolvedValue({
            success: false,
            payload: { error: 'No tickers found!' },
            error: { message: 'No tickers found!' },
        } as never);
        coingeckoRates.mockResolvedValue({ ts: 1, rates: { chf: 2200, usd: 2500 } });

        const result = await fetchCurrentFiatRates({
            ticker: { symbol: ETH },
            localCurrency: 'chf',
        });

        expect(result).toMatchObject({ rate: 2200, usdRate: 2500 });
    });

    it('takes every currency from Blockbook behind Electrum, dollars among them', async () => {
        blockbookRates.mockResolvedValue({ ts: 1, rates: { jpy: 9000000, usd: 60000 } });

        const result = await fetchCurrentFiatRates({
            ticker: { symbol: BTC },
            localCurrency: 'jpy',
            backendType: 'electrum',
        });

        expect(blockbookRates).toHaveBeenCalledWith('btc');
        expect(result).toMatchObject({ rate: 9000000, usdRate: 60000 });
    });

    it('prices bitcoin in bitcoin at exactly one, whatever Blockbook answers', async () => {
        backendRates.mockResolvedValue({
            success: true,
            payload: { ts: 1, rates: { btc: BTC_IN_BTC_PROVIDER_RATE, usd: 48000 } },
        } as never);

        const result = await fetchCurrentFiatRates({
            ticker: { symbol: BTC },
            localCurrency: 'btc',
        });

        expect(result).toMatchObject({ rate: 1, usdRate: 48000 });
    });

    it('prices bitcoin in bitcoin at exactly one, whatever CoinGecko answers', async () => {
        coingeckoRates.mockResolvedValue({
            ts: 1,
            rates: { btc: BTC_IN_BTC_PROVIDER_RATE, usd: 48000 },
        });

        const result = await fetchCurrentFiatRates({
            ticker: { symbol: BTC },
            localCurrency: 'btc',
            skipCache: true,
        });

        expect(result).toMatchObject({ rate: 1, usdRate: 48000 });
    });

    it('keeps no bitcoin rate where the provider has no dollars to go with it', async () => {
        backendRates.mockResolvedValue({
            success: true,
            payload: { ts: 1, rates: { btc: BTC_IN_BTC_PROVIDER_RATE, usd: -1 } },
        } as never);

        const result = await fetchCurrentFiatRates({
            ticker: { symbol: BTC },
            localCurrency: 'btc',
        });

        expect(result).toBeNull();
    });

    it('keeps the provider rate for another network priced in bitcoin', async () => {
        backendRates.mockResolvedValue({
            success: true,
            payload: { ts: 1, rates: { btc: 0.05, usd: 2500 } },
        } as never);

        const result = await fetchCurrentFiatRates({
            ticker: { symbol: ETH },
            localCurrency: 'btc',
        });

        expect(result).toMatchObject({ rate: 0.05, usdRate: 2500 });
    });

    it('keeps the provider rate for a token priced in bitcoin', async () => {
        backendRates.mockResolvedValue({
            success: true,
            payload: { ts: 1, rates: { btc: 0.00002, usd: 1 } },
        } as never);

        const result = await fetchCurrentFiatRates({
            ticker: { symbol: BTC, tokenAddress: toTokenAddress('token') },
            localCurrency: 'btc',
        });

        expect(result).toMatchObject({ rate: 0.00002, usdRate: 1 });
    });
});

describe(fetchLastWeekFiatRates.name, () => {
    it('prices bitcoin in bitcoin a week ago at exactly one', async () => {
        backendTimestampRates.mockResolvedValue({
            success: true,
            payload: { tickers: [{ ts: 1_000_000, rates: { btc: BTC_IN_BTC_PROVIDER_RATE } }] },
        } as never);

        const result = await fetchLastWeekFiatRates({
            ticker: { symbol: BTC },
            localCurrency: 'btc',
        });

        expect(result).toEqual({ rate: 1, lastTickerTimestamp: 1_000_000 });
    });

    it('leaves the -1 of an unknown bitcoin rate behind Electrum as it is', async () => {
        blockbookLastWeekRates.mockResolvedValue({
            tickers: [{ ts: 1_000_000, rates: { btc: -1 } }],
        } as never);

        const result = await fetchLastWeekFiatRates({
            ticker: { symbol: BTC },
            localCurrency: 'btc',
            backendType: 'electrum',
        });

        expect(result).toEqual({ rate: -1, lastTickerTimestamp: 1_000_000 });
    });
});

describe(getFiatRatesForTimestamps.name, () => {
    it('stamps each Blockbook ticker with the timestamp it answers and drops unknown rates', async () => {
        jest.mocked(TrezorBlockchain.getFiatRatesForTimestamps).mockResolvedValue({
            success: true,
            payload: {
                tickers: [
                    { ts: 1_000_120, rates: { usd: 100 } },
                    { ts: 1_003_600, rates: { usd: -1 } },
                    { ts: 1_007_260, rates: { usd: 300 } },
                ],
            },
        } as never);

        const result = await getFiatRatesForTimestamps(
            { symbol: ETH },
            [1_000_000, 1_003_600, 1_007_200],
            'usd',
            false,
        );

        expect(result?.tickers).toEqual([
            { ts: 1_000_000, rates: { usd: 100 } },
            { ts: 1_007_200, rates: { usd: 300 } },
        ]);
    });

    it('prices bitcoin in bitcoin at exactly one at every Blockbook timestamp', async () => {
        backendTimestampRates.mockResolvedValue({
            success: true,
            payload: {
                tickers: [
                    { ts: 1_000_000, rates: { btc: BTC_IN_BTC_PROVIDER_RATE } },
                    { ts: 1_003_600, rates: { btc: -1 } },
                ],
            },
        } as never);

        const result = await getFiatRatesForTimestamps(
            { symbol: BTC },
            [1_000_000, 1_003_600],
            'btc',
            false,
        );

        expect(result?.tickers).toEqual([{ ts: 1_000_000, rates: { btc: 1 } }]);
    });

    it('prices bitcoin in bitcoin at one behind Electrum, keeping gaps and other currencies', async () => {
        blockbookTimestampRates.mockResolvedValue({
            ts: 1,
            symbol: BTC,
            tickers: [
                { ts: 1_000_000, rates: { btc: BTC_IN_BTC_PROVIDER_RATE, usd: 48000 } },
                { ts: 1_003_600, rates: { btc: -1, usd: 48100 } },
            ],
        } as never);

        const result = await getFiatRatesForTimestamps(
            { symbol: BTC },
            [1_000_000, 1_003_600],
            'btc',
            true,
        );

        expect(result?.tickers).toEqual([
            { ts: 1_000_000, rates: { btc: 1, usd: 48000 } },
            { ts: 1_003_600, rates: { btc: -1, usd: 48100 } },
        ]);
    });

    it('prices bitcoin in bitcoin at exactly one at every CoinGecko timestamp', async () => {
        coingeckoTimestampRates.mockResolvedValue({
            ts: 1,
            symbol: BTC,
            tickers: [{ ts: 1_000_000, rates: { btc: BTC_IN_BTC_PROVIDER_RATE } }],
        });

        const result = await getFiatRatesForTimestamps(
            { symbol: BTC },
            [1_000_000],
            'btc',
            false,
            true,
        );

        expect(result?.tickers).toEqual([{ ts: 1_000_000, rates: { btc: 1 } }]);
    });
});
