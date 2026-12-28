import { accountSearchFn, isTokenMatchesSearch } from '@suite-common/wallet-utils';

import {
    type AccountAsset,
    type AccountAssets,
    type AccountWithOptionalLabel,
    type UseAccountAssetPickerSectionsParams,
} from './accountAssetTypes';

type FilterAccountAssetsParams = Pick<
    UseAccountAssetPickerSectionsParams,
    'accounts' | 'search' | 'shouldKeepNativeOnTokenMatch'
> & {
    getAccountLabel: (account: AccountWithOptionalLabel) => string;
};

export const filterAccountAssets = ({
    accounts,
    search,
    getAccountLabel,
    shouldKeepNativeOnTokenMatch = false,
}: FilterAccountAssetsParams): readonly AccountAssets[] => {
    const query = search.trim();
    if (!query) return accounts;

    const result: AccountAssets[] = [];
    for (const entry of accounts) {
        const { account } = entry;
        const matchesAccount = accountSearchFn(account, query, {
            tokensMatch: false,
            accountLabel: getAccountLabel(account),
        });
        if (matchesAccount) {
            result.push(entry);
            continue;
        }

        let hasTokenMatch = false;
        const keepAsset = (asset: AccountAsset) => {
            if (asset.type === 'native') return shouldKeepNativeOnTokenMatch;
            if (!isTokenMatchesSearch(asset.token, query)) return false;

            hasTokenMatch = true;

            return true;
        };

        const assets = entry.assets.filter(keepAsset);
        const groups = entry.groups
            ?.map(group => ({ ...group, assets: group.assets.filter(keepAsset) }))
            .filter(group => group.assets.length > 0);

        if (hasTokenMatch) {
            result.push({ account, assets, groups });
        }
    }

    return result;
};
