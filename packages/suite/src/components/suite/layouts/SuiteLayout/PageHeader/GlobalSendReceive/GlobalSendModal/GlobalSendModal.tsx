import { type ReactNode, useCallback, useRef } from 'react';
import { useSelector } from 'react-redux';

import { AssetsList } from '@suite/assets';
import { Translation } from '@suite/intl';
import { selectSelectedDevice } from '@suite-common/device';
import { type Account } from '@suite-common/wallet-types';
import { Box, Modal } from '@trezor/components';
import { useCurrentRef } from '@trezor/react-utils';

import { AssetGroupLabel } from '#src/components/suite/asset-picker/components/AssetRow/AssetGroupLabel';
import { AssetGroupSpace } from '#src/components/suite/asset-picker/components/AssetRow/AssetGroupSpace';
import { AssetGroupsCard } from '#src/components/suite/asset-picker/components/AssetRow/AssetGroupsCard';
import { ExpandableAssetRowGroup } from '#src/components/suite/asset-picker/components/AssetRow/ExpandableAssetRowGroup/ExpandableAssetRowGroup';
import { AssetsListEmpty } from '#src/components/suite/asset-picker/components/AssetsListEmpty/AssetsListEmpty';
import { useExpandableGroups } from '#src/components/suite/asset-picker/hooks/useExpandableGroups';
import { useFilterAccountsWithTokens } from '#src/components/suite/asset-picker/hooks/useFilterAccountsWithTokens';
import { useInsertGroupLabelsAndSpaces } from '#src/components/suite/asset-picker/hooks/useInsertGroupLabelsAndSpaces';
import { type AssetPickerListItem } from '#src/components/suite/asset-picker/types';
import { createTokenOption } from '#src/components/suite/asset-picker/utils/assetOptions';
import { getAssetPickerItemHeight } from '#src/components/suite/asset-picker/utils/assetPickerItemHeights';
import { globalSendReceiveFiltersSelectors } from '#src/slices/wallet/globalSendReceiveFilters';

import { GlobalSendReceiveAssetSearch } from '../GlobalSendReceiveAssetSearch/GlobalSendReceiveAssetSearch';
import { type GlobalSendTarget } from '../types';
import { GlobalSendAssetRow } from './GlobalSendAssetRow';
import { useAccountWithTokensOptions } from './hooks/useAccountWithTokensOptions';
import { type SendTargetOptionsState, selectSendTargetOptions } from './selectSendTargetOptions';

type GlobalSendModalProps = {
    targets?: readonly GlobalSendTarget[];
    allowedAccounts?: readonly Account[];
    heading?: ReactNode;
    description?: ReactNode;
    onCancel: (filledSearch: boolean) => void;
    onSubmit: (target: GlobalSendTarget, filledSearch: boolean) => void;
};

const LIST_HEIGHT = 480;

export function GlobalSendModal({
    targets,
    allowedAccounts,
    heading,
    description,
    onCancel,
    onSubmit,
}: GlobalSendModalProps) {
    const networkSymbolFilter = useSelector(globalSendReceiveFiltersSelectors.selectNetworkSymbol);
    const searchFilter = useSelector(globalSendReceiveFiltersSelectors.selectSearch);
    const { expandedGroupKeys, toggleGroup } = useExpandableGroups();
    const device = useSelector(selectSelectedDevice);

    const accountsWithTokens = useAccountWithTokensOptions({
        networkSymbolFilter,
        expandedHiddenTokensGroups: expandedGroupKeys,
        staticSessionId: device?.state?.staticSessionId ?? null,
    });
    const allowedKeys = allowedAccounts && new Set(allowedAccounts.map(account => account.key));
    const networks =
        allowedAccounts && Array.from(new Set(allowedAccounts.map(account => account.symbol)));
    const filteredAccountsWithTokens = useFilterAccountsWithTokens({
        accountsWithTokens: allowedKeys
            ? accountsWithTokens.filter(item => allowedKeys.has(item.account.key))
            : accountsWithTokens,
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
        <Modal
            width={600}
            padding={{ horizontal: 0, top: 16 }}
            heading={heading ?? <Translation id="SEND_TRANSACTION" />}
            description={description}
            onCancel={() => onCancel(filledSearch)}
        >
            {targetOptions === undefined && (
                <Box padding={{ horizontal: 16, bottom: 8 }}>
                    <GlobalSendReceiveAssetSearch
                        placeholder="TR_SEND_SEARCH"
                        networks={networks}
                        listRef={listRef}
                        modal={allowedAccounts ? undefined : 'send'}
                    />
                </Box>
            )}

            <AssetsListEmpty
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
        </Modal>
    );
}
