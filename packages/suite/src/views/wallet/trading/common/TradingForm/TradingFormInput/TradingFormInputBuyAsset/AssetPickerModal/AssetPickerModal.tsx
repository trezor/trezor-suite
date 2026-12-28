import { useState } from 'react';

import { AssetPickerEmpty, AssetPickerList, useThrottledAssetSearch } from '@suite/assets';
import { Translation, type TranslationKey } from '@suite/intl';
import { TradingAssetSearch } from '@suite/trading';
import { type TradingAssetOption } from '@suite-common/trading';
import { Column, Modal } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { useBuildTradingAssetOptions } from './hooks/useBuildTradingAssetOptions';

export type AssetPickerModalProps = {
    closeModal: () => void;
    heading: TranslationKey;
    onAssetSelect: (asset: TradingAssetOption) => void;
};

export function AssetPickerModal({ closeModal, heading, onAssetSelect }: AssetPickerModalProps) {
    const { search, throttledSearch, setSearch } = useThrottledAssetSearch();
    const [networkSymbol, setNetworkSymbol] = useState<NetworkSymbol | undefined>(undefined);

    const { rows, networks } = useBuildTradingAssetOptions({
        search: throttledSearch,
        networkSymbol,
    });

    const handleAssetClick = (asset: TradingAssetOption) => {
        onAssetSelect(asset);
        closeModal();
    };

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

                <AssetPickerList
                    sections={[{ rows }]}
                    onSelect={handleAssetClick}
                    height={530}
                    resetScrollKey={`${networkSymbol}${throttledSearch}`}
                    emptyState={
                        <AssetPickerEmpty
                            heading={<Translation id="TR_ASSET_PICKER_SEARCH_NO_RESULTS" />}
                            description={
                                <Translation id="TR_ASSET_PICKER_SEARCH_NO_RESULTS_DESCRIPTION" />
                            }
                        />
                    }
                />
            </Column>
        </Modal>
    );
}
