import { shallowEqual } from 'react-redux';

import { selectIsStakingAccountActive } from '@suite-common/earn-staking';
import { type DeviceKey } from '@suite-common/suite-types';
import { type WalletAssetKey, selectAccounts } from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { hasAccountOrTokenSpendableBalance } from '@suite-common/wallet-utils';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { selectDeviceAssetAccounts } from './assetAccountsSelectors';
import { type AssetTableState, selectWalletAssetContractAddress } from './homeAssetTableSelectors';

const createMemoizedSelector = createWeakMapSelector.withTypes<AssetTableState>();

const selectState = (state: AssetTableState) => state;

export const selectWalletAssetAccounts = createMemoizedSelector(
    [
        (
            state: AssetTableState,
            _assetKey: WalletAssetKey | undefined,
            deviceKey: DeviceKey | undefined,
        ) => selectDeviceAssetAccounts(state, deviceKey),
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

export const selectWalletAssetHoldingAccountKeys = createMemoizedSelector(
    [selectWalletAssetAccounts],
    (accounts): readonly AccountKey[] =>
        returnStableArrayIfEmpty(accounts.map(account => account.key)),
    { memoizeOptions: { resultEqualityCheck: shallowEqual } },
);

export const selectWalletAssetHasSpendableBalance = createMemoizedSelector(
    [
        selectWalletAssetAccounts,
        (
            state: AssetTableState,
            assetKey: WalletAssetKey | undefined,
            deviceKey: DeviceKey | undefined,
        ) => selectWalletAssetContractAddress(state, assetKey, false, deviceKey),
    ],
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
