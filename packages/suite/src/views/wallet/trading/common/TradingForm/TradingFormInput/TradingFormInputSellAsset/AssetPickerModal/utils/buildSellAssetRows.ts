import { NO_HIDDEN_ACCOUNT_IDS, filterOutHiddenAccountsIfAnyShown } from '@suite-common/suite-sync';
import { type SuiteSyncAccountId } from '@suite-common/suite-sync-storage';
import { type TokenDefinitionsState } from '@suite-common/token-definitions';
import { isSellableAccount } from '@suite-common/trading';
import { type RatesByKey } from '@suite-common/wallet-types';
import { filterAccountsByNetworkSymbol, isStellarContractToken } from '@suite-common/wallet-utils';
import { type BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import {
    type AccountWithOptionalLabel,
    type AssetRowOption,
} from '#src/components/suite/asset-picker/types';
import {
    createAccountOption,
    createTokenOption,
} from '#src/components/suite/asset-picker/utils/assetOptions';
import {
    enhanceTokensWithRates,
    getTokens,
    sortTokensWithRates,
} from '#src/utils/wallet/tokenUtils';

export type BuildSellAssetRowsProps = {
    accounts: readonly AccountWithOptionalLabel[];
    supportedNetworks: readonly NetworkSymbol[];
    networkSymbolFilter: NetworkSymbol | undefined;
    tokenDefinitions: TokenDefinitionsState | undefined;
    baseCurrencyCode: BaseCurrencyCode;
    fiatRates: RatesByKey;
    /** Hidden accounts are offered only for a network with no other account to sell from. */
    hiddenAccountIds?: ReadonlySet<SuiteSyncAccountId>;
};

export const buildSellAssetRows = ({
    accounts,
    supportedNetworks,
    networkSymbolFilter,
    tokenDefinitions,
    baseCurrencyCode,
    fiatRates,
    hiddenAccountIds = NO_HIDDEN_ACCOUNT_IDS,
}: BuildSellAssetRowsProps): { assetRows: AssetRowOption[]; networks: NetworkSymbol[] } => {
    const getTokensWithBalance = (account: AccountWithOptionalLabel) => {
        const { shownWithBalance, hiddenWithBalance } = getTokens({
            // No trading provider quotes Soroban contract tokens.
            tokens: (account.tokens ?? []).filter(token => !isStellarContractToken(token)),
            symbol: account.symbol,
            tokenDefinitions: tokenDefinitions?.[account.symbol]?.coin,
        });

        return shownWithBalance.concat(hiddenWithBalance);
    };

    const sellableAccounts = accounts.filter(account => {
        if (!isSellableAccount(account)) {
            return false;
        }

        return new BigNumber(account.balance).gt(0) || getTokensWithBalance(account).length > 0;
    });
    const validAccounts = [
        ...filterOutHiddenAccountsIfAnyShown(sellableAccounts, hiddenAccountIds),
    ];

    const networksInList = new Set(validAccounts.map(account => account.symbol));
    const networks = supportedNetworks.filter(symbol => networksInList.has(symbol));

    const assetRows: AssetRowOption[] = [];

    for (const account of filterAccountsByNetworkSymbol(validAccounts, networkSymbolFilter)) {
        if (new BigNumber(account.balance).gt(0)) {
            assetRows.push(createAccountOption(account));
        }

        enhanceTokensWithRates(
            getTokensWithBalance(account),
            baseCurrencyCode,
            account.symbol,
            fiatRates,
        )
            .sort(sortTokensWithRates)
            .forEach(token => {
                assetRows.push(createTokenOption(account, token));
            });
    }

    return { assetRows, networks };
};
