import { type ReactNode } from 'react';

import { type AssetPickerRow, type AssetPickerSection } from '@suite/assets';
import { Translation } from '@suite/intl';
import { type GlobalReceiveAssetListItem } from '@suite-common/receive';
import { type TradingAssetOption } from '@suite-common/trading';
import { type NetworkSymbol } from '@trezor/network-module-types';

type BuildGlobalReceiveSectionsParams = {
    myAssets: readonly GlobalReceiveAssetListItem[];
    otherAssets: readonly GlobalReceiveAssetListItem[];
    disabledTooltip?: ReactNode;
    isNetworkDisabled: (networkSymbol: NetworkSymbol) => boolean;
};

export const buildGlobalReceiveSections = ({
    myAssets,
    otherAssets,
    disabledTooltip,
    isNetworkDisabled,
}: BuildGlobalReceiveSectionsParams): AssetPickerSection<TradingAssetOption>[] => {
    const disabledByNetwork = new Map<NetworkSymbol, boolean>();
    const buildRow = ({
        asset,
        balance,
    }: GlobalReceiveAssetListItem): AssetPickerRow<TradingAssetOption> => {
        const { networkSymbol } = asset;
        let isDisabled = disabledByNetwork.get(networkSymbol);
        if (isDisabled === undefined) {
            isDisabled = isNetworkDisabled(networkSymbol);
            disabledByNetwork.set(networkSymbol, isDisabled);
        }

        return {
            networkSymbol,
            contractAddress: asset.isNativeToken ? undefined : asset.contractAddress,
            balance,
            isDisabled,
            disabledTooltip,
            'data-testid': `@global-receive/asset/${asset.id}`,
            value: asset,
        };
    };

    const hasLabels = myAssets.length > 0;

    return [
        {
            label: hasLabels ? <Translation id="TR_MY_ASSETS" /> : undefined,
            rows: myAssets.map(buildRow),
        },
        {
            label: hasLabels ? <Translation id="TR_GLOBAL_RECEIVE_ALL_ASSETS" /> : undefined,
            rows: otherAssets.map(buildRow),
        },
    ];
};
