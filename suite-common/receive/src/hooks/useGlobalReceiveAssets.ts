import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { selectHasBitcoinOnlyFirmware } from '@suite-common/device';
import { type TradingAssetOption } from '@suite-common/trading';
import { getMainnets } from '@suite-common/wallet-config';
import {
    selectDeviceSupportedNetworks,
    selectTransactions,
    useRankedTokenDefinitions,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { getGlobalReceiveAssetIdsWithHistory } from '../getGlobalReceiveAssetIdsWithHistory';
import {
    type GlobalReceiveAssetSections,
    buildGlobalReceiveAssetOptions,
    buildGlobalReceiveAssetSearchIndex,
    getGlobalReceiveAssetSections,
} from '../globalReceiveAssetUtils';
import { type ReceiveScopeRootState, selectReceiveScope } from '../receiveSelectors';

export type GlobalReceiveAssetCatalogStatus = 'loading' | 'ready' | 'error';

export type UseGlobalReceiveAssetsParams = {
    search: string;
    networkSymbols: NetworkSymbol[];
    otherAssetsLimit?: number;
    allowedAccountKeys?: readonly AccountKey[];
};

type UseGlobalReceiveAssetsReturn = GlobalReceiveAssetSections & {
    assets: TradingAssetOption[];
    scope: ReturnType<typeof selectReceiveScope> | undefined;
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
    search,
    networkSymbols,
    otherAssetsLimit,
    allowedAccountKeys,
}: UseGlobalReceiveAssetsParams): UseGlobalReceiveAssetsReturn => {
    const isBitcoinOnlyFirmware = useSelector(selectHasBitcoinOnlyFirmware);
    const scope = useSelector((state: ReceiveScopeRootState) =>
        selectReceiveScope(state, allowedAccountKeys),
    );
    // A folder limits existing destinations and balances, never the networks users can add.
    const { accounts, balances } = scope;
    const supportedNetworkSymbols = useSelector(selectDeviceSupportedNetworks);
    const transactions = useSelector(selectTransactions);
    const {
        data: definitions,
        isError,
        isFetching,
        refetch,
    } = useRankedTokenDefinitions({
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
        scope: allowedAccountKeys ? scope : undefined,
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
