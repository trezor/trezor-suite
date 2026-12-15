import { memo, useCallback, useState } from 'react';

import { ASSET_ITEM_HEIGHT, AssetItem } from '@suite/assets';
import { Translation, type TranslationKey } from '@suite/intl';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { type TradingAssetOption } from '@suite-common/trading';
import { Column } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { AssetsModal } from '#src/components/suite/asset-picker/components/AssetsModal/AssetsModal';
import { useSearchFilter } from '#src/components/suite/asset-picker/hooks/useSearchFilter';
import { useSelector } from '#src/hooks/suite/useSelector';

import {
    type TradingAssetListItem,
    useBuildTradingAssetOptions,
} from './hooks/useBuildTradingAssetOptions';
import { AssetListWrapper } from '../../TradingFormInputAssetPicker/AssetListWrapper/AssetListWrapper';
import { AssetPickerSearchHeader } from '../../TradingFormInputAssetPicker/AssetPickerSearchHeader/AssetPickerSearchHeader';

const getItemHeight = () => ASSET_ITEM_HEIGHT;

export type AssetPickerModalProps = {
    closeModal: () => void;
    heading: TranslationKey;
    onAssetSelect: (asset: TradingAssetOption) => void;
};

export const AssetPickerModal = memo(function AssetPickerModalInner({
    closeModal,
    heading,
    onAssetSelect,
}: AssetPickerModalProps) {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { search, throttledSearch, setSearch } = useSearchFilter();
    const [networkSymbol, setNetworkSymbol] = useState<NetworkSymbol | undefined>(undefined);

    const { listItems, networks } = useBuildTradingAssetOptions({
        deviceKey: selectedDeviceKey,
        search: throttledSearch,
        networkSymbol,
    });

    const handleAssetClick = useCallback(
        (asset: TradingAssetOption) => {
            onAssetSelect(asset);
            closeModal();
        },
        [closeModal, onAssetSelect],
    );

    const renderItem = useCallback(
        (item: TradingAssetListItem) => (
            <AssetItem
                networkSymbol={item.asset.networkSymbol}
                contractAddress={item.asset.isNativeToken ? undefined : item.asset.contractAddress}
                balance={item.balance}
                onClick={() => handleAssetClick(item.asset)}
                data-testid={`@asset-picker/buy/option/asset/${item.asset.id}`}
            />
        ),
        [handleAssetClick],
    );

    return (
        <AssetsModal onClose={closeModal} heading={<Translation id={heading} />} width={480}>
            <Column gap={8}>
                <AssetPickerSearchHeader
                    placeholder="TR_ASSET_PICKER_SEARCH_PLACEHOLDER"
                    search={search}
                    setSearch={setSearch}
                    networkFilter={networkSymbol}
                    setNetworkFilter={setNetworkSymbol}
                    networks={networks}
                    // eslint-disable-next-line jsx-a11y/no-autofocus
                    autoFocus
                />

                <AssetListWrapper
                    deviceKey={selectedDeviceKey}
                    renderItem={renderItem}
                    listItems={listItems}
                    getItemHeight={getItemHeight}
                    resetScrollTrigger={`${networkSymbol}${throttledSearch}${listItems.length}`}
                />
            </Column>
        </AssetsModal>
    );
});
