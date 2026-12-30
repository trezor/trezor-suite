import {
    type AccountAsset,
    type AccountAssets,
    type AccountWithOptionalLabel,
} from '@suite/account';
import { type TokenDefinitionsState } from '@suite-common/token-definitions';
import { isSellableAccount } from '@suite-common/trading';
import { getTokens } from '@suite-common/wallet-core';
import { type RatesByKey } from '@suite-common/wallet-types';
import {
    enhanceTokensWithRates,
    isStellarContractToken,
    sortTokensWithRates,
} from '@suite-common/wallet-utils';
import { type BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

type BuildAccountAssetRowsParams = {
    accounts: readonly AccountWithOptionalLabel[];
    supportedNetworks: readonly NetworkSymbol[];
    networkSymbolFilter: NetworkSymbol | undefined;
    tokenDefinitions: TokenDefinitionsState | undefined;
    baseCurrencyCode: BaseCurrencyCode;
    fiatRates: RatesByKey;
};

export const buildAccountAssetRows = ({
    accounts,
    supportedNetworks,
    networkSymbolFilter,
    tokenDefinitions,
    baseCurrencyCode,
    fiatRates,
}: BuildAccountAssetRowsParams) => {
    const getTokensWithBalance = (account: AccountWithOptionalLabel) => {
        const { shownWithBalance, hiddenWithBalance } = getTokens({
            // No trading provider quotes Soroban contract tokens.
            tokens: (account.tokens ?? []).filter(token => !isStellarContractToken(token)),
            symbol: account.symbol,
            tokenDefinitions: tokenDefinitions?.[account.symbol]?.coin,
        });

        return shownWithBalance.concat(hiddenWithBalance);
    };

    const accountAssets: AccountAssets[] = [];
    const networksInList = new Set<NetworkSymbol>();

    for (const account of accounts) {
        if (!isSellableAccount(account)) {
            continue;
        }

        const matchesNetwork = !networkSymbolFilter || account.symbol === networkSymbolFilter;
        const hasNativeBalance = new BigNumber(account.balance).gt(0);

        // Token-only accounts must still contribute to the network filter.
        const tokens = matchesNetwork || !hasNativeBalance ? getTokensWithBalance(account) : [];

        if (!hasNativeBalance && !tokens.length) {
            continue;
        }

        networksInList.add(account.symbol);

        if (!matchesNetwork) {
            continue;
        }

        const assets: AccountAsset[] = hasNativeBalance ? [{ type: 'native' }] : [];
        const sortedTokens = enhanceTokensWithRates(
            tokens,
            baseCurrencyCode,
            account.symbol,
            fiatRates,
        ).sort(sortTokensWithRates);

        for (const token of sortedTokens) {
            assets.push({ type: 'token', token });
        }

        accountAssets.push({ account, assets });
    }

    const networks = supportedNetworks.filter(symbol => networksInList.has(symbol));

    return { accountAssets, networks };
};
