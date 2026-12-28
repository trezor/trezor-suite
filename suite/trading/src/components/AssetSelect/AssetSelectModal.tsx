import { useState } from 'react';

import { AssetPickerEmpty, AssetPickerList, useThrottledAssetSearch } from '@suite/assets';
import { Translation, type TranslationKey } from '@suite/intl';
import {
    type TradeableAssetBalances,
    type TradeableAssetSearchIndex,
    filterTradeableAssetsBySearch,
} from '@suite-common/trading';
import { Column, Modal } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { TradingAssetSearch } from './TradingAssetSearch';
import { type AssetSelectOption } from './assetSelectTypes';

type AssetSelectModalProps = {
    options: AssetSelectOption[];
    networks: NetworkSymbol[];
    searchIndex: TradeableAssetSearchIndex<AssetSelectOption>;
    balances: TradeableAssetBalances;
    heading: TranslationKey;
    onSelect: (option: AssetSelectOption) => void;
    onClose: () => void;
};

export const AssetSelectModal = ({
    options,
    networks,
    searchIndex,
    balances,
    heading,
    onSelect,
    onClose,
}: AssetSelectModalProps) => {
    const { search, setSearch, throttledSearch } = useThrottledAssetSearch();
    const [networkFilter, setNetworkFilter] = useState<NetworkSymbol | undefined>(undefined);

    const rows = filterTradeableAssetsBySearch({
        assets: networkFilter
            ? options.filter(option => option.networkSymbol === networkFilter)
            : options,
        searchIndex,
        search: throttledSearch,
    }).map(option => ({
        networkSymbol: option.networkSymbol,
        contractAddress: option.contractAddress,
        balance: balances.get(option.id),
        'data-testid': `@asset-picker/buy/option/asset/${option.id}`,
        value: option,
    }));

    const handleSelect = (option: AssetSelectOption) => {
        onSelect(option);
        onClose();
    };

    return (
        <Modal
            heading={<Translation id={heading} />}
            onCancel={onClose}
            width={480}
            padding={{ horizontal: 0, top: 16 }}
        >
            <Column gap={8}>
                <TradingAssetSearch
                    search={search}
                    setSearch={setSearch}
                    networks={networks}
                    selectedNetwork={networkFilter}
                    onNetworkChange={setNetworkFilter}
                />
                <AssetPickerList
                    sections={[{ rows }]}
                    onSelect={handleSelect}
                    height={530}
                    resetScrollKey={`${networkFilter}${throttledSearch}`}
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
};
