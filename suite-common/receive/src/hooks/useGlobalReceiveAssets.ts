import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { type DeviceRootState, selectHasBitcoinOnlyFirmware } from '@suite-common/device';
import { type NetworksRootState } from '@suite-common/networks';
import { type DeviceKey } from '@suite-common/suite-types';
import { type TradingAssetOption, selectTradeableAssetBalances } from '@suite-common/trading';
import { getMainnets } from '@suite-common/wallet-config';
import {
    type WalletCoreCompoundRootState,
    selectAllAccountsToList,
    selectDeviceSupportedNetworks,
    selectTransactions,
} from '@suite-common/wallet-core';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { useRankedTokenDefinitions } from './useRankedTokenDefinitions';
import { getGlobalReceiveAssetIdsWithHistory } from '../getGlobalReceiveAssetIdsWithHistory';
import {
    type GlobalReceiveAssetSections,
    buildGlobalReceiveAssetOptions,
    buildGlobalReceiveAssetSearchIndex,
    getGlobalReceiveAssetSections,
} from '../globalReceiveAssetUtils';

export type GlobalReceiveAssetCatalogStatus = 'loading' | 'ready' | 'error';

export type UseGlobalReceiveAssetsParams = {
    deviceKey: DeviceKey | undefined;
    search: string;
    networkSymbols: NetworkSymbol[];
    otherAssetsLimit?: number;
};

type UseGlobalReceiveAssetsReturn = GlobalReceiveAssetSections & {
    assets: TradingAssetOption[];
    networks: NetworkSymbol[];
    catalogStatus: GlobalReceiveAssetCatalogStatus;
    retry: () => void;
};

const getCatalogStatus = (isReady: boolean, hasError: boolean): GlobalReceiveAssetCatalogStatus => {
    if (isReady) {
        return 'ready';
    }

    return hasError ? 'error' : 'loading';
};

/**
 * Loads the wallet-independent ranked catalogue once per session, except on Bitcoin-only firmware.
 * Device support is applied locally, never included in the request or cache key.
 */
export const useGlobalReceiveAssets = ({
    deviceKey,
    search,
    networkSymbols,
    otherAssetsLimit,
}: UseGlobalReceiveAssetsParams): UseGlobalReceiveAssetsReturn => {
    const isBitcoinOnlyFirmware = useSelector((state: DeviceRootState) =>
        selectHasBitcoinOnlyFirmware(state, deviceKey),
    );
    const supportedNetworkSymbols = useSelector((state: DeviceRootState & NetworksRootState) =>
        selectDeviceSupportedNetworks(state, deviceKey),
    );
    const balances = useSelector((state: Parameters<typeof selectTradeableAssetBalances>[0]) =>
        selectTradeableAssetBalances(state, deviceKey),
    );
    const accounts = useSelector((state: WalletCoreCompoundRootState) =>
        selectAllAccountsToList(state, deviceKey),
    );
    const transactions = useSelector(selectTransactions);
    const {
        data: definitions,
        isError,
        isFetching,
        refetch,
    } = useRankedTokenDefinitions({
        deviceKey,
        isFetchEnabled: true,
    });

    const supportedMainnets = useMemo(() => {
        if (isBitcoinOnlyFirmware) {
            return [];
        }

        const supportedSymbols = new Set(supportedNetworkSymbols);

        return getMainnets().filter(network => supportedSymbols.has(network.symbol));
    }, [isBitcoinOnlyFirmware, supportedNetworkSymbols]);
    const assets = useMemo(
        () =>
            buildGlobalReceiveAssetOptions({
                networks: supportedMainnets,
                definitions: definitions ?? [],
            }),
        [definitions, supportedMainnets],
    );
    const assetSearchIndex = useMemo(() => buildGlobalReceiveAssetSearchIndex(assets), [assets]);
    const assetIdsWithHistory = useMemo(
        () =>
            getGlobalReceiveAssetIdsWithHistory({
                accounts,
                networks: supportedMainnets,
                transactions,
            }),
        [accounts, supportedMainnets, transactions],
    );
    const assetSections = useMemo(
        () =>
            getGlobalReceiveAssetSections({
                assets,
                balances,
                assetIdsWithHistory,
                search,
                searchIndex: assetSearchIndex,
                networkSymbols,
                otherAssetsLimit,
            }),
        [
            assets,
            balances,
            assetIdsWithHistory,
            search,
            assetSearchIndex,
            networkSymbols,
            otherAssetsLimit,
        ],
    );
    const networks = useMemo(
        () => supportedMainnets.map(network => network.symbol),
        [supportedMainnets],
    );

    return {
        assets,
        ...assetSections,
        networks,
        catalogStatus: getCatalogStatus(
            isBitcoinOnlyFirmware || definitions !== undefined,
            isError && !isFetching,
        ),
        retry: () => {
            if (!isBitcoinOnlyFirmware) {
                void refetch();
            }
        },
    };
};
