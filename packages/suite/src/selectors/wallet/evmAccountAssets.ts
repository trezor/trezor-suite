import {
    type AccountListSection,
    type AssetTableState,
    getAccountListSectionAmount,
    selectAccountAssetOverview,
} from '@suite-common/assets';
import {
    selectBaseCurrency,
    selectCurrentFiatRates,
    selectEvmAccountMembers,
} from '@suite-common/wallet-core';
import { type AccountKey, type AssetBalance } from '@suite-common/wallet-types';
import { getFiatRateKey, isPositiveBalance, toFiatCurrency } from '@suite-common/wallet-utils';
import { createWeakMapSelector, weakMapMemoize } from '@trezor/redux-utils';

export type EvmAsset = { section: AccountListSection; balance: AssetBalance };

const selectNetworkAssets = createWeakMapSelector.withTypes<AssetTableState>()(
    [selectAccountAssetOverview, selectCurrentFiatRates, selectBaseCurrency],
    ({ listedSections, zeroBalanceSections }, rates, currency) => {
        const toAssets = (sections: readonly AccountListSection[]): EvmAsset[] =>
            sections.flatMap(section => {
                const holding = getAccountListSectionAmount(section);
                if (
                    !holding ||
                    (section.type === 'account' && !isPositiveBalance(holding.amount))
                ) {
                    return [];
                }

                const rateKey = getFiatRateKey(
                    section.account.symbol,
                    currency,
                    holding.tokenAddress,
                );
                const fiatAmount = toFiatCurrency({
                    amount: holding.amount,
                    rate: rates?.[rateKey]?.rate,
                });

                return [{ section, balance: { cryptoAmount: holding.amount, fiatAmount } }];
            });

        return { listed: toAssets(listedSections), zeroBalance: toAssets(zeroBalanceSections) };
    },
);

const combineAssets = weakMapMemoize((...lists: ReturnType<typeof selectNetworkAssets>[]) => ({
    listed: lists
        .flatMap(list => list.listed)
        .sort(
            (a, b) =>
                (b.balance.fiatAmount?.toNumber() ?? 0) - (a.balance.fiatAmount?.toNumber() ?? 0),
        ),
    zeroBalance: lists.flatMap(list => list.zeroBalance),
}));

export const selectEvmAccountAssets = (state: AssetTableState, accountKey: AccountKey) =>
    combineAssets(
        ...selectEvmAccountMembers(state, accountKey).map(member =>
            selectNetworkAssets(state, member.key),
        ),
    );
