import { type DebugRootState, selectIsDebugModeActive } from '@suite/debug';
import {
    type AssetAccount,
    selectDeviceAssetAccounts,
    selectListedWalletAssetNetworkSymbol,
} from '@suite-common/assets';
import { selectDeviceStaticSessionId, selectSelectedDeviceKey } from '@suite-common/device';
import { selectSupportedNetworkSymbols } from '@suite-common/networks';
import {
    type TokenDefinitionsRootState,
    selectTokenDefinitions,
} from '@suite-common/token-definitions';
import { getCryptoId, isAccountEligibleForTrade, isSellableAccount } from '@suite-common/trading';
import { selectAccounts, selectVisibleDeviceAccountsMap } from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { filterReceiveAccounts, isPositiveBalance } from '@suite-common/wallet-utils';
import { createWeakMapSelector } from '@trezor/redux-utils';

import {
    type RoutedAssetState,
    selectRoutedAssetKey,
} from '#src/views/home/AssetDetail/selectRoutedAssetKey';

type RoutedAssetTradeState = RoutedAssetState & DebugRootState & TokenDefinitionsRootState;

type RoutedAssetTradeAccountKeys = {
    buy: AccountKey | undefined;
    sell: AccountKey | undefined;
};

type SellableAssetAccount = {
    assetAccount: AssetAccount;
    account: Account;
};

const createMemoizedSelector = createWeakMapSelector.withTypes<RoutedAssetTradeState>();

export const selectRoutedAssetTradeAccountKeys = createMemoizedSelector(
    [
        selectDeviceAssetAccounts,
        selectAccounts,
        selectVisibleDeviceAccountsMap,
        selectSupportedNetworkSymbols,
        (state: RoutedAssetTradeState) =>
            selectDeviceStaticSessionId(state, selectSelectedDeviceKey(state)),
        selectIsDebugModeActive,
        selectTokenDefinitions,
        selectRoutedAssetKey,
        (state: RoutedAssetTradeState) =>
            selectListedWalletAssetNetworkSymbol(state, selectRoutedAssetKey(state)),
    ],
    (
        assetAccounts,
        accounts,
        accountsByKey,
        supportedNetworks,
        deviceState,
        isDebug,
        tokenDefinitions,
        assetKey,
        networkSymbol,
    ): RoutedAssetTradeAccountKeys => {
        const routedAssetAccounts = assetAccounts.filter(
            assetAccount => assetAccount.assetKey === assetKey,
        );

        const [buyAccount] =
            networkSymbol === undefined
                ? []
                : filterReceiveAccounts({
                      accounts,
                      supportedNetworks,
                      deviceState: deviceState ?? undefined,
                      symbol: networkSymbol,
                      isDebug,
                  });

        const sellableAssetAccounts = routedAssetAccounts.flatMap(
            (assetAccount): SellableAssetAccount[] => {
                const account = accountsByKey.get(assetAccount.accountKey);

                return account !== undefined && isSellableAccount(account)
                    ? [{ assetAccount, account }]
                    : [];
            },
        );
        const canSell = ({ assetAccount, account }: SellableAssetAccount) =>
            assetAccount.contractAddress === undefined
                ? isPositiveBalance(account.balance)
                : isAccountEligibleForTrade(
                      account,
                      'sell',
                      tokenDefinitions,
                      getCryptoId(assetAccount.networkSymbol, assetAccount.contractAddress),
                  );

        return {
            buy: buyAccount?.key,
            sell: sellableAssetAccounts.find(canSell)?.account.key,
        };
    },
);
