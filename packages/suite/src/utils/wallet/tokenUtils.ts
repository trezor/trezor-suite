import { type TranslationId } from '@suite/intl';
import { type TokenAddress } from '@suite-common/tokens';
import { type NetworkType } from '@suite-common/wallet-config';
import { type GetTokensOutputType, getTokens } from '@suite-common/wallet-core';
import { type Account, type Rate, type RatesByKey } from '@suite-common/wallet-types';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { type TokenInfo } from '@trezor/connect';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

export { getTokens, type GetTokensOutputType };

export interface TokensWithRates extends TokenInfo {
    // `null` when the token has no fiat rate, so an unknown value is never shown as zero.
    fiatValue: BigNumber | null;
    fiatRate?: Rate;
}

const compareFiatValues = (a: BigNumber | null, b: BigNumber | null) => {
    if (a && b) return b.minus(a).toNumber();

    return Number(b !== null) - Number(a !== null);
};

// Sums only the known values; `null` when none is known.
export const sumFiatValues = (values: (BigNumber | null)[]) =>
    values.reduce<BigNumber | null>(
        (total, value) => (value === null ? total : (total ?? new BigNumber(0)).plus(value)),
        null,
    );

// sort by 1. total fiat, 2. token price, 3. symbol length, 4. alphabetically
export const sortTokensWithRates = (a: TokensWithRates, b: TokensWithRates) => {
    const balanceSort =
        // Sort by balance multiplied by USD rate, tokens without a rate last
        compareFiatValues(a.fiatValue, b.fiatValue) ||
        // If balance is equal, sort by USD rate
        (b.fiatRate?.rate || -1) - (a.fiatRate?.rate || -1) ||
        // If USD rate is equal or missing, sort by symbol length
        (a.symbol || '').length - (b.symbol || '').length ||
        // If symbol length is equal, sort by symbol name alphabetically
        (a.symbol || '').localeCompare(b.symbol || '', undefined, { sensitivity: 'base' });

    return balanceSort;
};

export const enhanceTokensWithRates = (
    tokens: Account['tokens'],
    baseCurrencyCode: BaseCurrencyCode,
    symbol: NetworkSymbol,
    rates?: RatesByKey,
) => {
    if (!tokens?.length) return [];

    const tokensWithRates = tokens.map(token => {
        const tokenFiatRateKey = getFiatRateKey(
            symbol,
            baseCurrencyCode,
            token.contract as TokenAddress,
        );
        const fiatRate = rates?.[tokenFiatRateKey];

        const fiatValue =
            fiatRate?.rate === undefined
                ? null
                : new BigNumber(token.balance || 0).multipliedBy(fiatRate.rate);

        return {
            ...token,
            fiatRate,
            fiatValue,
        };
    });

    return tokensWithRates;
};

export type EnahncedTokenInfoWithFiat = ReturnType<typeof enhanceTokensWithRates>[number];

export const getTokenAddressTranslationId = (networkType: NetworkType): TranslationId => {
    switch (networkType) {
        case 'solana':
            return 'TR_TOKEN_ADDRESS';
        case 'cardano':
            return 'TR_POLICY_ID_ADDRESS';
        default:
            return 'TR_CONTRACT_ADDRESS';
    }
};
