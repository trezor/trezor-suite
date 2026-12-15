import { type ReactNode, useCallback, useRef } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import {
    type DeviceRootState,
    selectDeviceByKey,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { Box, Divider } from '@trezor/components';
import { useCurrentRef } from '@trezor/react-utils';

import { AssetGroupLabel } from '#src/components/suite/asset-picker/components/AssetRow/AssetGroupLabel';
import { AssetGroupSpace } from '#src/components/suite/asset-picker/components/AssetRow/AssetGroupSpace';
import { AssetGroupsCard } from '#src/components/suite/asset-picker/components/AssetRow/AssetGroupsCard';
import { ExpandableAssetRowGroup } from '#src/components/suite/asset-picker/components/AssetRow/ExpandableAssetRowGroup/ExpandableAssetRowGroup';
import { AssetsList } from '#src/components/suite/asset-picker/components/AssetsList/AssetsList';
import { AssetsListEmpty } from '#src/components/suite/asset-picker/components/AssetsListEmpty/AssetsListEmpty';
import { AssetsModal } from '#src/components/suite/asset-picker/components/AssetsModal/AssetsModal';
import { useExpandableGroups } from '#src/components/suite/asset-picker/hooks/useExpandableGroups';
import { useFilterAccountsWithTokens } from '#src/components/suite/asset-picker/hooks/useFilterAccountsWithTokens';
import { useInsertGroupLabelsAndSpaces } from '#src/components/suite/asset-picker/hooks/useInsertGroupLabelsAndSpaces';
import { type AssetPickerListItem } from '#src/components/suite/asset-picker/types';
import { createTokenOption } from '#src/components/suite/asset-picker/utils/assetOptions';
import { getAssetPickerItemHeight } from '#src/components/suite/asset-picker/utils/assetPickerItemHeights';
import { globalSendReceiveFiltersSelectors } from '#src/slices/wallet/globalSendReceiveFilters';

import { AssetSearchWithNetworkFilter } from '../AssetSearchWithNetworkFilter/AssetSearchWithNetworkFilter';
import { type GlobalSendTarget } from '../types';
import { GlobalSendAssetRow } from './GlobalSendAssetRow';
import { useAccountWithTokensOptions } from './hooks/useAccountWithTokensOptions';
import { type SendTargetOptionsState, selectSendTargetOptions } from './selectSendTargetOptions';

type GlobalSendModalProps = {
    targets?: readonly GlobalSendTarget[];
    description?: ReactNode;
    onCancel: (filledSearch: boolean) => void;
    onSubmit: (target: GlobalSendTarget, filledSearch: boolean) => void;
};

const LIST_HEIGHT = 480;

export function GlobalSendModal({
    targets,
    description,
    onCancel,
    onSubmit,
}: GlobalSendModalProps) {
    const networkSymbolFilter = useSelector(globalSendReceiveFiltersSelectors.selectNetworkSymbol);
    const searchFilter = useSelector(globalSendReceiveFiltersSelectors.selectSearch);
    const { expandedGroupKeys, toggleGroup } = useExpandableGroups();
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const device = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, selectedDeviceKey),
    );

    const accountsWithTokens = useAccountWithTokensOptions({
        deviceKey: selectedDeviceKey,
        networkSymbolFilter,
        expandedHiddenTokensGroups: expandedGroupKeys,
        staticSessionId: device?.state?.staticSessionId ?? null,
    });
    const filteredAccountsWithTokens = useFilterAccountsWithTokens({
        accountsWithTokens,
        search: searchFilter,
        shouldKeepAccountWithMatchedToken: false,
    });
    const targetOptions = useSelector((state: SendTargetOptionsState) =>
        selectSendTargetOptions(state, targets),
    );
    const listOptions = targetOptions ?? filteredAccountsWithTokens;
    const globalSendListItems = useInsertGroupLabelsAndSpaces(listOptions);

    const submitRef = useCurrentRef(onSubmit);
    const listRef = useRef<HTMLDivElement>(null);
    const filledSearch = useSelector(globalSendReceiveFiltersSelectors.filledSearch);

    const handleAssetClick = useCallback(
        (target: GlobalSendTarget) => {
            submitRef.current?.(target, filledSearch);
        },
        [submitRef, filledSearch],
    );

    const renderItem = useCallback(
        (item: AssetPickerListItem) => {
            switch (item.type) {
                case 'group-label':
                    return <AssetGroupLabel label={item.label} />;

                case 'group-space':
                    return <AssetGroupSpace size={item.size} />;

                case 'account':
                case 'token':
                    return <GlobalSendAssetRow item={item} onClick={handleAssetClick} />;

                case 'hidden-tokens':
                    return (
                        <AssetGroupsCard height={getAssetPickerItemHeight(item)}>
                            <ExpandableAssetRowGroup
                                label="TR_HIDDEN_TOKENS"
                                account={item.account}
                                items={item.tokens.map(token =>
                                    createTokenOption(item.account, token),
                                )}
                                renderItem={groupItem =>
                                    groupItem.type === 'token' && (
                                        <GlobalSendAssetRow
                                            item={groupItem}
                                            onClick={handleAssetClick}
                                            isInsideGroup
                                        />
                                    )
                                }
                                expanded={item.expanded}
                                onExpandToggle={expanded => {
                                    toggleGroup(item.account.key, expanded);
                                }}
                            />
                        </AssetGroupsCard>
                    );
            }
        },
        [handleAssetClick, toggleGroup],
    );

    return (
        <AssetsModal
            heading={<Translation id="SEND_TRANSACTION" />}
            description={description}
            onClose={() => onCancel(filledSearch)}
        >
            {targetOptions === undefined && (
                <>
                    <Box padding={{ horizontal: 16 }}>
                        <AssetSearchWithNetworkFilter
                            deviceKey={device?.key}
                            placeholder="TR_SEND_SEARCH"
                            listRef={listRef}
                            modal="send"
                        />
                    </Box>

                    <Divider margin={{ top: 16 }} />
                </>
            )}

            <AssetsListEmpty
                deviceKey={selectedDeviceKey}
                isEmpty={listOptions.length === 0}
                heading={filledSearch ? 'TR_ACCOUNT_SEARCH_NO_RESULTS' : 'TR_ACCOUNT_NO_ACCOUNTS'}
                height={LIST_HEIGHT}
            >
                <AssetsList
                    items={globalSendListItems}
                    renderItem={renderItem}
                    getItemHeight={getAssetPickerItemHeight}
                    height={LIST_HEIGHT}
                    ref={listRef}
                />
            </AssetsListEmpty>
        </AssetsModal>
    );
}
