import { type AssetAccountsRootState, selectDeviceAssetAccounts } from '@suite-common/assets';
import { type DeviceKey } from '@suite-common/suite-types';
import { type WalletAssetKey, selectVisibleDeviceAccountsMap } from '@suite-common/wallet-core';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';

import { type GlobalSendTarget } from './types';

const createMemoizedSelector = createWeakMapSelector.withTypes<AssetAccountsRootState>();

export const selectAssetSendTargets = createMemoizedSelector(
    [
        (
            state: AssetAccountsRootState,
            _assetKey: WalletAssetKey,
            deviceKey: DeviceKey | undefined,
        ) => selectDeviceAssetAccounts(state, deviceKey),
        (
            state: AssetAccountsRootState,
            _assetKey: WalletAssetKey,
            deviceKey: DeviceKey | undefined,
        ) => selectVisibleDeviceAccountsMap(state, deviceKey),
        (_state: AssetAccountsRootState, assetKey: WalletAssetKey) => assetKey,
    ],
    (assetAccounts, accountsByKey, assetKey): GlobalSendTarget[] =>
        returnStableArrayIfEmpty(
            assetAccounts.flatMap((assetAccount): GlobalSendTarget[] => {
                const account = accountsByKey.get(assetAccount.accountKey);

                if (assetAccount.assetKey !== assetKey || account === undefined) {
                    return [];
                }

                const { contractAddress } = assetAccount;

                if (contractAddress === undefined && !isPositiveBalance(account.balance)) {
                    return [];
                }

                return [{ account, contractAddress }];
            }),
        ),
);
