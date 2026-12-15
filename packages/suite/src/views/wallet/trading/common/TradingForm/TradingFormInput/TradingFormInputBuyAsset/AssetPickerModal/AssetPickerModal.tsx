import { memo, useCallback, useState } from 'react';

import { ASSET_ITEM_HEIGHT, AssetItem } from '@suite/assets';
import { Translation, type TranslationKey } from '@suite/intl';
import { TradingAssetSearch } from '@suite/trading';
import { type TradingAssetOption } from '@suite-common/trading';
import { Column, Modal } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { useSearchFilter } from '#src/components/suite/asset-picker/hooks/useSearchFilter';

import {
    type TradingAssetListItem,
    useBuildTradingAssetOptions,
} from './hooks/useBuildTradingAssetOptions';
import { AssetListWrapper } from '../../TradingFormInputAssetPicker/AssetListWrapper/AssetListWrapper';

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
    const { search, throttledSearch, setSearch } = useSearchFilter();
    const [networkSymbol, setNetworkSymbol] = useState<NetworkSymbol | undefined>(undefined);

    const { listItems, networks } = useBuildTradingAssetOptions({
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
        <Modal
            onCancel={closeModal}
            heading={<Translation id={heading} />}
            width={480}
            padding={{ horizontal: 0, top: 16 }}
        >
            <Column gap={8}>
                <TradingAssetSearch
                    search={search}
                    setSearch={setSearch}
                    networks={networks}
                    selectedNetwork={networkSymbol}
                    onNetworkChange={setNetworkSymbol}
                />

                <AssetListWrapper
                    renderItem={renderItem}
                    listItems={listItems}
                    getItemHeight={getItemHeight}
                    resetScrollTrigger={`${networkSymbol}${throttledSearch}${listItems.length}`}
                />
            </Column>
        </Modal>
    );
});
