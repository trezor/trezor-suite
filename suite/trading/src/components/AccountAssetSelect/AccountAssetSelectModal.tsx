import { useState } from 'react';

import { type CryptoId } from 'invity-api';

import { type AccountAssetSelection, useAccountAssetPickerSections } from '@suite/account';
import { AssetPickerEmpty, AssetPickerList, useThrottledAssetSearch } from '@suite/assets';
import { Translation, type TranslationKey } from '@suite/intl';
import { Column, Modal } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { getAccountTestId } from './buildGroupedAssetOptions';
import { useAccountAssetSelectOptions } from './useAccountAssetSelectOptions';
import { TradingAssetSearch } from '../AssetSelect/TradingAssetSearch';

const getTestId = ({ account, token }: AccountAssetSelection) => {
    const prefix = getAccountTestId(account);

    return token ? `${prefix}/token/${token.symbol}` : prefix;
};

type AccountAssetSelectModalProps = {
    supportedCryptoIds: CryptoId[];
    heading: TranslationKey;
    onSelect: (selection: AccountAssetSelection) => void;
    onClose: () => void;
};

export const AccountAssetSelectModal = ({
    supportedCryptoIds,
    heading,
    onSelect,
    onClose,
}: AccountAssetSelectModalProps) => {
    const { search, throttledSearch, setSearch } = useThrottledAssetSearch();
    const [networkFilter, setNetworkFilter] = useState<NetworkSymbol | undefined>(undefined);
    const { accounts, networks } = useAccountAssetSelectOptions({
        supportedCryptoIds,
        networkFilter,
    });
    const sections = useAccountAssetPickerSections({
        accounts,
        search: throttledSearch,
        getTestId,
    });

    const handleSelect = (selection: AccountAssetSelection) => {
        onSelect(selection);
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
};
