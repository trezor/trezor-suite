import { toTokenAddress } from '@suite-common/tokens';
import { type Rate, type RatesByKey } from '@suite-common/wallet-types';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { type TokenInfo } from '@trezor/connect';
import { type NetworkSymbol } from '@trezor/network-module-types';
import type { BigNumber } from '@trezor/utils';

import { getTokenFiatBalance } from './accountUtils';
import { getFiatRateKey } from './fiatRatesUtils';

export type TokensWithRates = TokenInfo & {
    fiatValue: BigNumber | null;
    fiatRate?: Rate;
};

const compareFiatValues = (a: BigNumber | null, b: BigNumber | null) => {
    if (a && b) return b.comparedTo(a) ?? 0;

    return Number(b !== null) - Number(a !== null);
};

export const sortTokensWithRates = (a: TokensWithRates, b: TokensWithRates) =>
    compareFiatValues(a.fiatValue, b.fiatValue) ||
    (b.fiatRate?.rate || -1) - (a.fiatRate?.rate || -1) ||
    (a.symbol || '').length - (b.symbol || '').length ||
    (a.symbol || '').localeCompare(b.symbol || '', undefined, { sensitivity: 'base' });

export const enhanceTokensWithRates = (
    tokens: readonly TokenInfo[] | undefined,
    baseCurrencyCode: BaseCurrencyCode,
    symbol: NetworkSymbol,
    rates?: RatesByKey,
): TokensWithRates[] => {
    if (!tokens?.length) return [];

    return tokens.map(token => {
        const tokenFiatRateKey = getFiatRateKey(
            symbol,
            baseCurrencyCode,
            toTokenAddress(token.contract),
        );

        return {
            ...token,
            fiatRate: rates?.[tokenFiatRateKey],
            fiatValue: getTokenFiatBalance({
                accountSymbol: symbol,
                token,
                baseCurrencyCode,
                rates,
            }),
        };
    });
};
