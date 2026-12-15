import {
    type AssetTableState,
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetNetworkSymbol,
} from '@suite-common/assets';
import { type DeviceKey } from '@suite-common/suite-types';
import {
    type StellarContractTokensRootState,
    type WalletAssetKey,
    selectVisibleDeviceAccounts,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';

type StellarContractTokenWatchingAccountsState = AssetTableState & StellarContractTokensRootState;

const createMemoizedSelector =
    createWeakMapSelector.withTypes<StellarContractTokenWatchingAccountsState>();

export const selectStellarContractTokenWatchingAccounts = createMemoizedSelector(
    [
        (state, _assetKey: WalletAssetKey | undefined, deviceKey: DeviceKey | undefined) =>
            selectVisibleDeviceAccounts(state, deviceKey),
        state => state.wallet.stellarContractTokens,
        (state, assetKey: WalletAssetKey | undefined, deviceKey: DeviceKey | undefined) =>
            selectListedWalletAssetNetworkSymbol(state, assetKey, deviceKey),
        (state, assetKey: WalletAssetKey | undefined, deviceKey: DeviceKey | undefined) =>
            selectListedWalletAssetContractAddress(state, assetKey, deviceKey),
    ],
    (accounts, watchedContractsByAccount, networkSymbol, contractAddress): readonly Account[] =>
        returnStableArrayIfEmpty(
            contractAddress === undefined
                ? []
                : accounts.filter(
                      account =>
                          account.symbol === networkSymbol &&
                          (watchedContractsByAccount[account.key]?.includes(contractAddress) ??
                              false),
                  ),
        ),
);
