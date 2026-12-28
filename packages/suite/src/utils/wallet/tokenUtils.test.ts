import { asNetworkSymbol } from '@trezor/network-module-types';

import { getTokensFixtures } from './__fixtures__/tokenUtils';
import { getTokens } from './tokenUtils';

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
