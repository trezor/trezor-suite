import {
    type AssetTableState,
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetNetworkSymbol,
} from '@suite-common/assets';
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
        selectVisibleDeviceAccounts,
        state => state.wallet.stellarContractTokens,
        (state, assetKey: WalletAssetKey | undefined) =>
            selectListedWalletAssetNetworkSymbol(state, assetKey),
        (state, assetKey: WalletAssetKey | undefined) =>
            selectListedWalletAssetContractAddress(state, assetKey),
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
