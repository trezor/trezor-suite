import { type AssetTableState } from '@suite-common/assets';
import {
    type WalletAssetKey,
    type WalletCoreCompoundRootState,
    selectAllAccountsToList,
    selectEvmAccountsByKey,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { createWeakMapSelector } from '@trezor/redux-utils';

import {
    expandAccountKeys,
    selectAccountFolders,
    selectHiddenAccountKeys,
} from '#src/reducers/wallet/accountFolders';
import { type AccountFolder } from '#src/types/wallet/accountFolders';
import { selectAccountFolderAssets } from '#src/views/accountFolders/detail/accountFolderSelectors';

export type PortfolioState = AssetTableState & WalletCoreCompoundRootState;

const selectPortfolioKeys = createWeakMapSelector([selectAllAccountsToList], accounts =>
    accounts.map(account => account.key),
);

export const selectPortfolio = (state: PortfolioState) =>
    selectAccountFolderAssets(state, selectPortfolioKeys(state));

const selectPortfolioAssets = createWeakMapSelector(
    [selectPortfolio],
    ({ assets }) => new Map(assets.map(asset => [asset.assetKey, asset])),
);

export const selectPortfolioAsset = (state: PortfolioState, assetKey: WalletAssetKey) =>
    selectPortfolioAssets(state).get(assetKey);

export const selectAccountLocations = createWeakMapSelector(
    [selectAccountFolders, selectHiddenAccountKeys, selectEvmAccountsByKey],
    (folders, hiddenKeys, groups) => {
        const byAccount = new Map<AccountKey, AccountFolder | 'hidden'>();
        for (const key of expandAccountKeys(hiddenKeys, groups)) byAccount.set(key, 'hidden');

        for (const folder of folders) {
            for (const key of expandAccountKeys(folder.accountKeys, groups)) {
                byAccount.set(key, folder);
            }
        }

        return byAccount;
    },
);
