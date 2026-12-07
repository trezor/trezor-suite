import { memo, useCallback, useState } from 'react';

import { Translation, type TranslationKey } from '@suite/intl';
import { type TradingAssetOption } from '@suite-common/trading';
import { Column } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { AssetRowAsset } from '#src/components/suite/asset-picker/components/AssetRow/AssetRowAsset/AssetRowAsset';
import { AssetsModal } from '#src/components/suite/asset-picker/components/AssetsModal/AssetsModal';
import { ASSET_ROW_HEIGHT } from '#src/components/suite/asset-picker/constants';
import { useSearchFilter } from '#src/components/suite/asset-picker/hooks/useSearchFilter';

import {
    type TradingAssetListItem,
    useBuildTradingAssetOptions,
} from './hooks/useBuildTradingAssetOptions';
import { AssetListWrapper } from '../../TradingFormInputAssetPicker/AssetListWrapper/AssetListWrapper';
import { AssetPickerSearchHeader } from '../../TradingFormInputAssetPicker/AssetPickerSearchHeader/AssetPickerSearchHeader';

const getItemHeight = () => ASSET_ROW_HEIGHT;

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
            <AssetRowAsset
                asset={item.asset}
                balance={item.balance}
                onClick={handleAssetClick}
                dataTestId={`@asset-picker/buy/option/asset/${item.asset.id}`}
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
                    renderItem={renderItem}
                    listItems={listItems}
                    getItemHeight={getItemHeight}
                    resetScrollTrigger={`${networkSymbol}${throttledSearch}${listItems.length}`}
                />
            </Column>
        </AssetsModal>
    );
});
