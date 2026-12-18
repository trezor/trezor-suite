import { selectAssetNameText } from '@suite/assets';
import {
    type AssetTableState,
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetFiatValue,
    selectListedWalletAssetNetworkSymbol,
    selectListedWalletAssetTokenSymbol,
    selectShownWalletAssetKeys,
    selectWalletAssetAccounts,
} from '@suite-common/assets';
import { selectNetworkConfig } from '@suite-common/networks';
import { type TokenAddress } from '@suite-common/tokens';
import { type Account, type BaseCurrencyAmount } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { isNotUndefined } from '@trezor/utils';

export type OwnedSearchAssetsState = AssetTableState;

export type OwnedSearchAsset = {
    assetKey: string;
    networkSymbol: NetworkSymbol;
    contractAddress?: TokenAddress;
    name: string;
    ticker: string;
    networkName: string;
    isTestnet: boolean;
    fiatValue?: BaseCurrencyAmount;
    accounts: readonly Account[];
};

/** The assets the selected wallet holds, in the order of the Home asset table. */
export const getOwnedSearchAssets = (state: OwnedSearchAssetsState): OwnedSearchAsset[] =>
    selectShownWalletAssetKeys(state)
        .map((assetKey): OwnedSearchAsset | undefined => {
            const networkSymbol = selectListedWalletAssetNetworkSymbol(state, assetKey);
            const network =
                networkSymbol === undefined ? null : selectNetworkConfig(state, networkSymbol);

            if (networkSymbol === undefined || network === null) {
                return undefined;
            }

            const contractAddress = selectListedWalletAssetContractAddress(state, assetKey);
            const ticker =
                selectListedWalletAssetTokenSymbol(state, assetKey) ?? network.displaySymbol;

            return {
                assetKey,
                networkSymbol,
                contractAddress,
                name: selectAssetNameText(state, networkSymbol, contractAddress) ?? ticker,
                ticker,
                networkName: network.name,
                isTestnet: network.testnet,
                fiatValue: selectListedWalletAssetFiatValue(state, assetKey),
                accounts: selectWalletAssetAccounts(state, assetKey),
            };
        })
        .filter(isNotUndefined);
