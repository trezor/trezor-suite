import { type HiddenAccountsRootState, selectSelectedDeviceHiddenAccountIds } from '@suite/account';
import { type AssetAccountsRootState, selectDeviceAssetAccounts } from '@suite-common/assets';
import { getIsAccountHidden } from '@suite-common/suite-sync';
import { type WalletAssetKey, selectVisibleDeviceAccountsMap } from '@suite-common/wallet-core';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';

import { type GlobalSendTarget } from './types';

type AssetSendTargetsState = AssetAccountsRootState & HiddenAccountsRootState;

const createMemoizedSelector = createWeakMapSelector.withTypes<AssetSendTargetsState>();

export const selectAssetSendTargets = createMemoizedSelector(
    [
        selectDeviceAssetAccounts,
        selectVisibleDeviceAccountsMap,
        selectSelectedDeviceHiddenAccountIds,
        (_state: AssetSendTargetsState, assetKey: WalletAssetKey) => assetKey,
    ],
    (assetAccounts, accountsByKey, hiddenAccountIds, assetKey): GlobalSendTarget[] => {
        const targets = assetAccounts.flatMap((assetAccount): GlobalSendTarget[] => {
            const account = accountsByKey.get(assetAccount.accountKey);

            if (assetAccount.assetKey !== assetKey || account === undefined) {
                return [];
            }

            const { contractAddress } = assetAccount;

            if (contractAddress === undefined && !isPositiveBalance(account.balance)) {
                return [];
            }

            return [{ account, contractAddress }];
        });
        // Hidden accounts are offered to send from only when no shown account holds the asset.
        const shownTargets = targets.filter(
            ({ account }) => !getIsAccountHidden(account, hiddenAccountIds),
        );

        return returnStableArrayIfEmpty(shownTargets.length > 0 ? shownTargets : targets);
    },
);
