import { useRef, useState } from 'react';
import { useThrottle } from 'react-use';

import { ASSET_ITEM_HEIGHT, AssetItem, AssetsList, useListScrollReset } from '@suite/assets';
import { Translation, type TranslationKey } from '@suite/intl';
import {
    type TradeableAssetBalances,
    type TradeableAssetSearchIndex,
    filterTradeableAssetsBySearch,
} from '@suite-common/trading';
import { Column, Modal, Paragraph } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { AssetSearchHeader } from './AssetSearchHeader';
import { type AssetSelectOption } from './assetSelectTypes';

const LIST_HEIGHT = 530;
const SEARCH_THROTTLE_MS = 250;

const getItemHeight = () => ASSET_ITEM_HEIGHT;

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
    const [search, setSearch] = useState('');
    const throttledSearch = useThrottle(search, SEARCH_THROTTLE_MS);
    const [networkFilter, setNetworkFilter] = useState<NetworkSymbol | undefined>(undefined);
    const listRef = useRef<HTMLDivElement>(null);

    const listItems = filterTradeableAssetsBySearch({
        assets: networkFilter
            ? options.filter(option => option.networkSymbol === networkFilter)
            : options,
        searchIndex,
        search: throttledSearch,
    });

    useListScrollReset(listRef, `${networkFilter}${throttledSearch}${listItems.length}`);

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
                <AssetSearchHeader
                    search={search}
                    onSearchChange={setSearch}
                    networkFilter={networkFilter}
                    onNetworkFilterChange={setNetworkFilter}
                    networks={networks}
                />
                {listItems.length > 0 ? (
                    <AssetsList
                        items={listItems}
                        renderItem={option => (
                            <AssetItem
                                networkSymbol={option.networkSymbol}
                                contractAddress={option.contractAddress}
                                balance={balances.get(option.id)}
                                onClick={() => handleSelect(option)}
                                data-testid={`@asset-picker/buy/option/asset/${option.id}`}
                            />
                        )}
                        getItemHeight={getItemHeight}
                        height={LIST_HEIGHT}
                        ref={listRef}
                    />
                ) : (
                    <Column
                        alignItems="center"
                        justifyContent="center"
                        gap={4}
                        margin={{ vertical: 32 }}
                        height={LIST_HEIGHT}
                    >
                        <Paragraph typographyStyle="body-md">
                            <Translation id="TR_ASSET_PICKER_SEARCH_NO_RESULTS" />
                        </Paragraph>
                        <Paragraph
                            textWrap="balance"
                            align="center"
                            maxWidth={320}
                            intent="neutral"
                            priority="secondary"
                            typographyStyle="body-sm"
                        >
                            <Translation id="TR_ASSET_PICKER_SEARCH_NO_RESULTS_DESCRIPTION" />
                        </Paragraph>
                    </Column>
                )}
            </Column>
        </Modal>
    );
};
