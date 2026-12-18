import { type TranslationFunction } from '@suite/intl';
import { type GotoPayload } from '@suite/router';
import { selectNativeTokenName, selectNetworkConfigs } from '@suite-common/networks';
import {
    type AccountsRootState,
    type WalletSettingsRootState,
    selectAllAccountsToList,
    selectEnabledNetworks,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';

import { type GlobalSearchItem } from '../globalSearchTypes';
import { type OwnedSearchAsset, type OwnedSearchAssetsState } from './getOwnedSearchAssets';

const SUGGESTED_ASSET_COUNT = 5;

export type AssetSearchItemsState = OwnedSearchAssetsState &
    AccountsRootState &
    WalletSettingsRootState;

type BuildAssetSearchItemsParams = {
    state: AssetSearchItemsState;
    ownedAssets: readonly OwnedSearchAsset[];
    translationString: TranslationFunction;
    isAssetDetailAvailable: boolean;
};

const getAccountRoute = ({ symbol, index, accountType }: Account): GotoPayload => ({
    routeName: 'wallet-index',
    params: { symbol, accountIndex: index, accountType },
});

const NETWORK_SETTINGS_ROUTE: GotoPayload = { routeName: 'settings-coins' };

type BuildOwnedAssetItemsParams = Pick<
    BuildAssetSearchItemsParams,
    'ownedAssets' | 'isAssetDetailAvailable'
>;

const buildOwnedAssetItems = ({
    ownedAssets,
    isAssetDetailAvailable,
}: BuildOwnedAssetItemsParams): GlobalSearchItem[] =>
    ownedAssets.map((asset, index) => {
        const [firstAccount] = asset.accounts;
        const assetDetailRoute: GotoPayload = {
            routeName: 'suite-asset',
            params: { symbol: asset.networkSymbol, contractAddress: asset.contractAddress },
        };
        // The asset page exists only with the asset-first Home; without it the asset's first
        // account is the closest page there is.
        const payload =
            isAssetDetailAvailable || firstAccount === undefined
                ? assetDetailRoute
                : getAccountRoute(firstAccount);

        return {
            id: `asset:${asset.assetKey}`,
            section: 'assets',
            title: `${asset.name} (${asset.ticker})`,
            hint: asset.fiatValue ? { type: 'fiat', amount: asset.fiatValue } : undefined,
            keywords: [asset.networkName],
            icon: {
                type: 'asset',
                networkSymbol: asset.networkSymbol,
                contractAddress: asset.contractAddress,
            },
            target: { type: 'route', payload },
            isSuggested: index < SUGGESTED_ASSET_COUNT,
        };
    });

type BuildNotOwnedAssetItemsParams = Pick<
    BuildAssetSearchItemsParams,
    'state' | 'ownedAssets' | 'translationString'
>;

/**
 * The native coins of the networks the device supports and the wallet holds nothing of. A coin
 * on an enabled network leads to its first account, any other to the network settings.
 */
const buildNotOwnedAssetItems = ({
    state,
    ownedAssets,
    translationString,
}: BuildNotOwnedAssetItemsParams): GlobalSearchItem[] => {
    const ownedNativeSymbols = new Set(
        ownedAssets
            .filter(asset => asset.contractAddress === undefined)
            .map(asset => asset.networkSymbol),
    );
    const enabledNetworks = selectEnabledNetworks(state);
    const accounts = selectAllAccountsToList(state);

    return selectNetworkConfigs(state)
        .filter(
            network =>
                !network.testnet &&
                !network.isDebugOnlyNetwork &&
                !ownedNativeSymbols.has(network.symbol),
        )
        .map(network => {
            const account = accounts.find(({ symbol }) => symbol === network.symbol);
            const isEnabled = enabledNetworks.includes(network.symbol);
            const status = translationString(
                isEnabled
                    ? 'TR_GLOBAL_SEARCH_ASSET_NOT_OWNED'
                    : 'TR_GLOBAL_SEARCH_ASSET_NOT_ENABLED',
            );
            // The coin of a network built on another one is the coin of that other network, such
            // as ETH on Arbitrum. Listing it by the coin would repeat "Ethereum" once per such
            // network, so it goes by the name of the network instead.
            const nativeTokenName = network.settlementLayer
                ? undefined
                : selectNativeTokenName(state, network.symbol);

            return {
                id: `asset:not-owned:${network.symbol}`,
                section: 'assets',
                title: nativeTokenName
                    ? `${nativeTokenName} (${network.displaySymbol})`
                    : network.name,
                hint: { type: 'text', text: status },
                keywords: nativeTokenName ? [network.name] : [],
                icon: { type: 'asset', networkSymbol: network.symbol },
                target: {
                    type: 'route',
                    payload:
                        isEnabled && account !== undefined
                            ? getAccountRoute(account)
                            : NETWORK_SETTINGS_ROUTE,
                },
            };
        });
};

export const buildAssetSearchItems = ({
    state,
    ownedAssets,
    translationString,
    isAssetDetailAvailable,
}: BuildAssetSearchItemsParams): GlobalSearchItem[] => [
    ...buildOwnedAssetItems({ ownedAssets, isAssetDetailAvailable }),
    ...buildNotOwnedAssetItems({ state, ownedAssets, translationString }),
];
