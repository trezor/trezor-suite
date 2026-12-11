import { toTokenAddress } from '@suite-common/tokens';
import { type Account, type RatesByKey, asTimestamp } from '@suite-common/wallet-types';
import { mockAccountToken } from '@suite-common/wallet-types/mocks';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import { getTokensFixtures } from './__fixtures__/tokenUtils';
import {
    enhanceTokensWithRates,
    getTokens,
    sortTokensWithRates,
    sumFiatValues,
} from './tokenUtils';

describe('getTokens', () => {
    getTokensFixtures.forEach(
        ({ testName, tokens, symbol, coinDefinitions, searchQuery, result }) => {
            test(testName, () => {
                const networkSymbol = asNetworkSymbol(symbol);

                expect(
                    getTokens({
                        tokens,
                        symbol: networkSymbol,
                        tokenDefinitions: coinDefinitions,
                        searchQuery,
                    }),
                ).toStrictEqual(result);
            });
        },
    );
});

describe('enhanceTokensWithRates and sortTokensWithRates', () => {
    const USDT_CONTRACT = toTokenAddress('0xdac17f958d2ee523a2206206994597c13d831ec7');
    const SHIB_CONTRACT = toTokenAddress('0x95ad61b0a150d79219dcf64e1e6cc01f0b64c4ce');
    const RATELESS_CONTRACT = toTokenAddress('0x2222222222222222222222222222222222222222');

    const createRate = (rate: number) => ({
        rate,
        lastTickerTimestamp: asTimestamp(1_000_000),
        lastSuccessfulFetchTimestamp: asTimestamp(1_000_000),
        isLoading: false,
        error: null,
        ticker: { symbol: 'eth' as NetworkSymbol },
    });

    const fiatRates: RatesByKey = {
        [getFiatRateKey(asNetworkSymbol('eth'), 'usd', USDT_CONTRACT)]: createRate(1),
        [getFiatRateKey(asNetworkSymbol('eth'), 'usd', SHIB_CONTRACT)]: createRate(0.00001),
    };

    const createToken = (contract: string, symbol: string, balance: string) =>
        mockAccountToken({ name: symbol, symbol, contract: toTokenAddress(contract), balance });

    const sortTokens = (tokens: Account['tokens']) =>
        enhanceTokensWithRates(tokens, 'usd', asNetworkSymbol('eth'), fiatRates).toSorted(
            sortTokensWithRates,
        );

    it('sorts by descending fiat value, not by balance', () => {
        const sorted = sortTokens([
            createToken(SHIB_CONTRACT, 'SHIB', '1000'),
            createToken(USDT_CONTRACT, 'USDT', '20'),
        ]);

        expect(sorted.map(token => token.symbol)).toEqual(['USDT', 'SHIB']);
    });

    it('values a token by its balance times its rate', () => {
        const sorted = sortTokens([createToken(SHIB_CONTRACT, 'SHIB', '1000')]);

        expect(sorted.map(token => token.fiatValue?.toNumber())).toEqual([0.01]);
    });

    it('gives a token without a rate no fiat value and sorts it last', () => {
        const sorted = sortTokens([
            createToken(RATELESS_CONTRACT, 'RATELESS', '1000'),
            createToken(USDT_CONTRACT, 'USDT', '20'),
        ]);

        expect(sorted.map(token => [token.symbol, token.fiatValue?.toNumber() ?? null])).toEqual([
            ['USDT', 20],
            ['RATELESS', null],
        ]);
    });

    it('values nothing when no rates are given at all', () => {
        const enhanced = enhanceTokensWithRates(
            [createToken(USDT_CONTRACT, 'USDT', '20')],
            'usd',
            asNetworkSymbol('eth'),
        );

        expect(enhanced.map(token => token.fiatValue)).toEqual([null]);
    });

    it('values nothing when the rate fetch failed', () => {
        const enhanced = enhanceTokensWithRates(
            [createToken(RATELESS_CONTRACT, 'RATELESS', '1000')],
            'usd',
            asNetworkSymbol('eth'),
            {
                [getFiatRateKey(asNetworkSymbol('eth'), 'usd', RATELESS_CONTRACT)]: {
                    ...createRate(0),
                    rate: undefined,
                    error: 'Error: Missing token definition',
                },
            },
        );

        expect(enhanced.map(token => token.fiatValue)).toEqual([null]);
    });

    it('leaves the given tokens in their original order', () => {
        const tokens = [
            createToken(SHIB_CONTRACT, 'SHIB', '1000'),
            createToken(USDT_CONTRACT, 'USDT', '20'),
        ];

        sortTokens(tokens);

        expect(tokens.map(token => token.symbol)).toEqual(['SHIB', 'USDT']);
    });

    it('returns nothing for an account without tokens', () => {
        expect(sortTokens(undefined)).toEqual([]);
        expect(sortTokens([])).toEqual([]);
    });
});

describe('sumFiatValues', () => {
    it.each([
        { description: 'no values', values: [], expected: null },
        { description: 'only unknown values', values: [null, null], expected: null },
        {
            description: 'known values',
            values: [new BigNumber(1), new BigNumber(2)],
            expected: '3',
        },
        {
            description: 'known and unknown values',
            values: [new BigNumber(1), null, new BigNumber(2)],
            expected: '3',
        },
    ])('sums $description', ({ values, expected }) => {
        expect(sumFiatValues(values)?.toFixed() ?? null).toBe(expected);
    });
});
