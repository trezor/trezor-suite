import { type DeviceKey } from '@suite-common/suite-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { useFilterAccountsWithTokens } from '#src/components/suite/asset-picker/hooks/useFilterAccountsWithTokens';
import { useInsertGroupLabelsAndSpaces } from '#src/components/suite/asset-picker/hooks/useInsertGroupLabelsAndSpaces';
import { type AssetGroupKey } from '#src/components/suite/asset-picker/utils/assetGroupKey';

import { useGroupedAssetOptions } from './useGroupedAssetOptions';
import { useSellAssetRows } from './useSellAssetRows';

export type UseBuildTradingAssetOptionsProps = {
    deviceKey: DeviceKey | undefined;
    search: string;
    networkSymbol: NetworkSymbol | undefined;
    expandedGroupKeys: AssetGroupKey[];
};

export function useBuildTradingAssetOptions({
    deviceKey,
    search,
    networkSymbol,
    expandedGroupKeys,
}: UseBuildTradingAssetOptionsProps) {
    const { networks, assetRows } = useSellAssetRows({
        deviceKey,
        networkSymbolFilter: networkSymbol,
    });

    const filteredAssetRows = useFilterAccountsWithTokens({
        accountsWithTokens: assetRows,
        search,
        shouldKeepAccountWithMatchedToken: false,
    });
    const groupedAssetOptions = useGroupedAssetOptions(filteredAssetRows, expandedGroupKeys);
    const listItems = useInsertGroupLabelsAndSpaces(groupedAssetOptions);

    return { listItems, networks };
}
