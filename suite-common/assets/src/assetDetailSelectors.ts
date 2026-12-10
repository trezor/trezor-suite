import { shallowEqual } from 'react-redux';

import { selectIsStakingAccountActive } from '@suite-common/earn-staking';
import { type WalletAssetKey, selectAccounts } from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { hasAccountOrTokenSpendableBalance, isPositiveBalance } from '@suite-common/wallet-utils';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { selectDeviceAssetAccounts } from './assetAccountsSelectors';
import { type AssetTableState, selectWalletAssetContractAddress } from './homeAssetTableSelectors';

const createMemoizedSelector = createWeakMapSelector.withTypes<AssetTableState>();

const selectState = (state: AssetTableState) => state;

export const selectWalletAssetAccounts = createMemoizedSelector(
    [
        selectDeviceAssetAccounts,
        selectAccounts,
        (_state: AssetTableState, assetKey: WalletAssetKey | undefined) => assetKey,
    ],
    (assetAccounts, accounts, assetKey): readonly Account[] => {
        const accountKeys = new Set(
            assetAccounts
                .filter(assetAccount => assetAccount.assetKey === assetKey)
                .map(assetAccount => assetAccount.accountKey),
        );

        return returnStableArrayIfEmpty(accounts.filter(account => accountKeys.has(account.key)));
    },
    { memoizeOptions: { resultEqualityCheck: shallowEqual } },
);

/**
 * The accounts with some of the asset on them. Unlike `selectWalletAssetAccounts`, an empty
 * account of the coin is left out. A coin staked outside the account's balance counts, as it
 * does in the asset's balance.
 */
export const selectWalletAssetFundedAccounts = createMemoizedSelector(
    [
        selectWalletAssetAccounts,
        selectDeviceAssetAccounts,
        (_state: AssetTableState, assetKey: WalletAssetKey | undefined) => assetKey,
    ],
    (accounts, assetAccounts, assetKey): readonly Account[] => {
        const fundedAccountKeys = new Set(
            assetAccounts
                .filter(
                    assetAccount =>
                        assetAccount.assetKey === assetKey &&
                        isPositiveBalance(assetAccount.cryptoBalance),
                )
                .map(assetAccount => assetAccount.accountKey),
        );

        return returnStableArrayIfEmpty(
            accounts.filter(account => fundedAccountKeys.has(account.key)),
        );
    },
    { memoizeOptions: { resultEqualityCheck: shallowEqual } },
);

export const selectWalletAssetHoldingAccountKeys = createMemoizedSelector(
    [selectWalletAssetAccounts],
    (accounts): readonly AccountKey[] =>
        returnStableArrayIfEmpty(accounts.map(account => account.key)),
    { memoizeOptions: { resultEqualityCheck: shallowEqual } },
);

export const selectWalletAssetHasSpendableBalance = createMemoizedSelector(
    [selectWalletAssetAccounts, selectWalletAssetContractAddress],
    (accounts, contractAddress): boolean =>
        accounts.some(account =>
            hasAccountOrTokenSpendableBalance({ account, tokenContract: contractAddress }),
        ),
);

export const selectWalletAssetUnstakedAccounts = createMemoizedSelector(
    [selectState, selectWalletAssetAccounts],
    (state, accounts): readonly Account[] =>
        returnStableArrayIfEmpty(
            accounts
                .filter(account => !selectIsStakingAccountActive(state, account.key))
                .sort(
                    (left, right) =>
                        new BigNumber(right.formattedBalance).comparedTo(left.formattedBalance) ??
                        0,
                ),
        ),
    { memoizeOptions: { resultEqualityCheck: shallowEqual } },
);
