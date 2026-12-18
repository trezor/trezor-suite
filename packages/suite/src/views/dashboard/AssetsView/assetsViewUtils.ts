import { type TokenDefinition } from '@suite-common/token-definitions';
import { type RatesByKey } from '@suite-common/wallet-types';
import { sumFiatValues } from '@suite-common/wallet-utils';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { type TokenInfo } from '@trezor/connect';
import { type NetworkSymbol } from '@trezor/network-module-types';

import {
    enhanceTokensWithRates,
    getTokens,
    sortTokensWithRates,
} from '#src/utils/wallet/tokenUtils';

export const getAssetTokensData = (
    assetTokens: TokenInfo[],
    symbol: NetworkSymbol,
    baseCurrencyCode: BaseCurrencyCode,
    coinDefinitions?: TokenDefinition,
    currentFiatRates?: RatesByKey,
) => {
    const tokens = getTokens({
        tokens: assetTokens ?? [],
        symbol,
        tokenDefinitions: coinDefinitions,
    });
    const tokensWithRates = enhanceTokensWithRates(
        tokens.shownWithBalance ?? [],
        baseCurrencyCode,
        symbol,
        currentFiatRates,
    );
    const sortedTokens = tokensWithRates.sort(sortTokensWithRates);
    const tokensFiatBalance = sumFiatValues(sortedTokens.map(token => token.fiatValue));

    const shouldRenderTokenRow = tokens.shownWithBalance?.length > 0 && !!tokensFiatBalance?.gt(0);

    return { tokensFiatBalance, shouldRenderTokenRow };
};
