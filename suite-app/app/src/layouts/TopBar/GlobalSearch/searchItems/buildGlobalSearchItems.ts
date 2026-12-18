import { type TranslationFunction } from '@suite/intl';
import {
    type TransactionsRootState,
    selectAllAccountsToList,
    selectTransactions,
} from '@suite-common/wallet-core';
import {
    type SelectAccountLabelsForSearchState,
    selectAccountsLabelsForSearch,
} from '@trezor/suite';

import { type GlobalSearchItem } from '../globalSearchTypes';
import { buildAccountSearchItems } from './buildAccountSearchItems';
import { type ActionSearchItemsState, buildActionSearchItems } from './buildActionSearchItems';
import { type AssetSearchItemsState, buildAssetSearchItems } from './buildAssetSearchItems';
import { type PageSearchItemsState, buildPageSearchItems } from './buildPageSearchItems';
import { type SettingSearchItemsState, buildSettingSearchItems } from './buildSettingSearchItems';
import { buildTransactionSearchItems } from './buildTransactionSearchItems';
import { getOwnedSearchAssets } from './getOwnedSearchAssets';

export type GlobalSearchItemsState = ActionSearchItemsState &
    AssetSearchItemsState &
    PageSearchItemsState &
    SelectAccountLabelsForSearchState &
    SettingSearchItemsState &
    TransactionsRootState;

type BuildGlobalSearchItemsParams = {
    state: GlobalSearchItemsState;
    translationString: TranslationFunction;
    /** The asset-first Home is an experiment, and the asset pages exist only with it. */
    isAssetFirstHome: boolean;
};

/**
 * Everything the global search can find, read from the store in one go. Nothing here leaves the
 * app: account labels, addresses and transaction IDs are only matched against what is typed.
 */
export const buildGlobalSearchItems = ({
    state,
    translationString,
    isAssetFirstHome,
}: BuildGlobalSearchItemsParams): GlobalSearchItem[] => {
    const ownedAssets = getOwnedSearchAssets(state);
    const accounts = selectAllAccountsToList(state);
    const accountLabels = selectAccountsLabelsForSearch(state, accounts);

    return [
        ...buildPageSearchItems({ state, translationString, isAssetFirstHome }),
        ...buildActionSearchItems({ state, ownedAssets, translationString }),
        ...buildAssetSearchItems({
            state,
            ownedAssets,
            translationString,
            isAssetDetailAvailable: isAssetFirstHome,
        }),
        ...buildAccountSearchItems({ accounts, accountLabels, translationString }),
        ...buildSettingSearchItems(state, translationString),
        ...buildTransactionSearchItems({
            accounts,
            accountLabels,
            transactions: selectTransactions(state),
            translationString,
        }),
    ];
};
