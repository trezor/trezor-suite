import { useState } from 'react';

import { type AccountAssetSelection, useAccountAssetPickerSections } from '@suite/account';
import { AssetPickerEmpty, AssetPickerList, useThrottledAssetSearch } from '@suite/assets';
import { Translation, type TranslationKey } from '@suite/intl';
import { TradingAssetSearch } from '@suite/trading';
import { Column, Modal } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { useGroupedAssetOptions } from './hooks/useGroupedAssetOptions';
import { useSellAssetRows } from './hooks/useSellAssetRows';
import { type UseUpdateFormInputParams, useUpdateFormInput } from './hooks/useUpdateFormInput';
import { getAccountTestId } from './utils/buildGroupedAssetOptions';

const getTestId = ({ account, token }: AccountAssetSelection) => {
    const prefix = getAccountTestId(account);

    return token ? `${prefix}/token/${token.symbol}` : prefix;
};

export type AssetPickerModalProps = UseUpdateFormInputParams & {
    heading: TranslationKey;
};

export function AssetPickerModal({ closeModal, heading, onAssetSelect }: AssetPickerModalProps) {
    const { search, throttledSearch, setSearch } = useThrottledAssetSearch();
    const [networkFilter, setNetworkFilter] = useState<NetworkSymbol | undefined>(undefined);
    const { accountAssets, networks } = useSellAssetRows({ networkSymbolFilter: networkFilter });
    const accounts = useGroupedAssetOptions(accountAssets);
    const sections = useAccountAssetPickerSections({
        accounts,
        search: throttledSearch,
        getTestId,
    });
    const handleSelect = useUpdateFormInput({ closeModal, onAssetSelect });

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
                    selectedNetwork={networkFilter}
                    onNetworkChange={setNetworkFilter}
                />
                <AssetPickerList
                    sections={sections}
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
}
