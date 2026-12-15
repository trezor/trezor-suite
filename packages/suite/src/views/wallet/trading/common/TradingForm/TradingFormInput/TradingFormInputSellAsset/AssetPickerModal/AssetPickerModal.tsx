import { memo, useCallback, useState } from 'react';

import { Translation, type TranslationKey } from '@suite/intl';
import { TradingAssetSearch } from '@suite/trading';
import { Column, Modal } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { AssetGroupLabel } from '#src/components/suite/asset-picker/components/AssetRow/AssetGroupLabel';
import { AssetGroupSpace } from '#src/components/suite/asset-picker/components/AssetRow/AssetGroupSpace';
import { AssetGroupsCard } from '#src/components/suite/asset-picker/components/AssetRow/AssetGroupsCard';
import { ExpandableAssetRowGroup } from '#src/components/suite/asset-picker/components/AssetRow/ExpandableAssetRowGroup/ExpandableAssetRowGroup';
import { useExpandableGroups } from '#src/components/suite/asset-picker/hooks/useExpandableGroups';
import { useSearchFilter } from '#src/components/suite/asset-picker/hooks/useSearchFilter';
import {
    type AccountWithOptionalLabel,
    type AssetGroupOption,
    type AssetPickerListItem,
    type AssetRowOption,
} from '#src/components/suite/asset-picker/types';
import {
    type AssetGroupKey,
    getAssetGroupKey,
} from '#src/components/suite/asset-picker/utils/assetGroupKey';
import { getAssetPickerItemHeight } from '#src/components/suite/asset-picker/utils/assetPickerItemHeights';

import { SellAssetRow } from './SellAssetRow';
import { useBuildTradingAssetOptions } from './hooks/useBuildTradingAssetOptions';
import { type UseUpdateFormInputProps, useUpdateFormInput } from './hooks/useUpdateFormInput';
import { AssetListWrapper } from '../../TradingFormInputAssetPicker/AssetListWrapper/AssetListWrapper';

const getAccountTestId = (account: AccountWithOptionalLabel) =>
    `@asset-picker/sell/option/${account.accountType}/${account.symbol}/${account.index}`;

export type AssetPickerModalProps = {
    closeModal: () => void;
    heading: TranslationKey;
    onAssetSelect: UseUpdateFormInputProps['onAssetSelect'];
};

export const AssetPickerModal = memo(function AssetPickerModalInner({
    closeModal,
    heading,
    onAssetSelect,
}: AssetPickerModalProps) {
    const { search, throttledSearch, setSearch } = useSearchFilter();

    const [networkFilter, setNetworkFilter] = useState<NetworkSymbol | undefined>(undefined);
    const { expandedGroupKeys, toggleGroup } = useExpandableGroups<AssetGroupKey>();

    const { listItems, networks } = useBuildTradingAssetOptions({
        search: throttledSearch,
        networkSymbol: networkFilter,
        expandedGroupKeys,
    });

    const { handleAccountClick, handleTokenClick } = useUpdateFormInput({
        closeModal,
        onAssetSelect,
    });

    const renderAssetRow = useCallback(
        (item: AssetRowOption, { isInsideGroup = false, isSelectable = true } = {}) => {
            const { account } = item;
            const accountTestId = getAccountTestId(account);

            return (
                <SellAssetRow
                    item={item}
                    isDisabled={!isSelectable}
                    isInsideGroup={isInsideGroup}
                    data-testid={
                        item.type === 'token'
                            ? `${accountTestId}/token/${item.token.symbol}`
                            : accountTestId
                    }
                    onClick={() =>
                        item.type === 'token'
                            ? handleTokenClick(item.token, account)
                            : handleAccountClick(account)
                    }
                />
            );
        },
        [handleAccountClick, handleTokenClick],
    );

    const renderAssetGroup = useCallback(
        (account: AccountWithOptionalLabel, group: AssetGroupOption) => {
            const isLowBalance = group.type === 'low-balance-group';

            return (
                <ExpandableAssetRowGroup
                    key={group.type}
                    label={
                        isLowBalance
                            ? 'TR_ASSET_PICKER_LOW_BALANCE'
                            : 'TR_ASSET_PICKER_NON_TRADABLE'
                    }
                    account={account}
                    items={group.items}
                    renderItem={groupItem =>
                        renderAssetRow(groupItem, {
                            isInsideGroup: true,
                            isSelectable: isLowBalance,
                        })
                    }
                    expanded={group.expanded}
                    onExpandToggle={expanded => {
                        toggleGroup(getAssetGroupKey(account.key, group.type), expanded);
                    }}
                    dataTestId={`${getAccountTestId(account)}/${
                        isLowBalance ? 'low-balance' : 'non-tradable'
                    }`}
                />
            );
        },
        [renderAssetRow, toggleGroup],
    );

    const renderItem = useCallback(
        (item: AssetPickerListItem) => {
            switch (item.type) {
                case 'account':
                case 'token':
                    return renderAssetRow(item);

                case 'group-label':
                    return <AssetGroupLabel label={item.label} />;

                case 'group-space':
                    return <AssetGroupSpace size={item.size} />;

                case 'asset-groups':
                    return (
                        <AssetGroupsCard height={getAssetPickerItemHeight(item)}>
                            {item.groups.map(group => renderAssetGroup(item.account, group))}
                        </AssetGroupsCard>
                    );
            }
        },
        [renderAssetRow, renderAssetGroup],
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
                    selectedNetwork={networkFilter}
                    onNetworkChange={setNetworkFilter}
                />

                <AssetListWrapper
                    listItems={listItems}
                    renderItem={renderItem}
                    getItemHeight={getAssetPickerItemHeight}
                    resetScrollTrigger={`${networkFilter}${search}${listItems.length}`}
                />
            </Column>
        </Modal>
    );
});
