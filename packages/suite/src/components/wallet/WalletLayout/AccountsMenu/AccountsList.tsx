import { type ReactNode, type RefObject, memo, useState } from 'react';

import { selectCoinjoinIsPreloading } from '@suite/coinjoin';
import { Translation } from '@suite/intl';
import { type RouteParams, selectRouterApp, selectRouterParams } from '@suite/router';
import { selectEvmAccountsByKey } from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { type TokenInfo } from '@trezor/blockchain-link-types';
import {
    type BaseItemProps,
    Box,
    Divider,
    Icon,
    Row,
    Tooltip,
    VirtualizedList,
} from '@trezor/components';
import { EyeSlashIcon } from '@trezor/icons';
import { exhaustive } from '@trezor/type-utils';

import { useAccountSearch } from '#src/hooks/suite/useAccountSearch';
import { useSelector } from '#src/hooks/suite/useSelector';
import {
    selectAccountFolders,
    selectHiddenAccountKeys,
    selectLooseAccountKeys,
} from '#src/reducers/wallet/accountFolders';
import { useResponsiveContext } from '#src/support/suite/ResponsiveContext';
import { type AccountFolder } from '#src/types/wallet/accountFolders';
import { selectDiscoveryOverallStatus } from '#src/utils/wallet/selectDiscoveryOverallStatus';

import { type AccountVisibility } from './AccountFilter';
import { AccountFolderRow } from './AccountFolderRow';
import { AccountItemSkeleton } from './AccountItemSkeleton';
import { AccountSection } from './AccountSection';
import { AccountsMenuNotice } from './AccountsMenuNotice';
import { EvmAccountTip } from './EvmAccountTip';
import { isAccountSelected } from './isAccountSelected';
import { useAccountSearchResults } from './useAccountSearchResults';

const SECTION_GAP = 4;
const OVERSCAN_SECTION_COUNT = 8;

// Keep the account focus rings inside the scroll viewport.
const LIST_PADDING = { horizontal: 8, bottom: 20 } as const;

// Every section is measured once it mounts; this is only the starting guess used to size the
// scrollbar for sections that have not been rendered yet. A plain account row is 58px tall.
const ESTIMATED_SECTION_HEIGHT = 58;

const SKELETON_ITEM_KEY = 'coinjoin-preloading-skeleton';

type AccountGroup = 'loose' | 'folder' | 'hidden';

type AccountsListItem = BaseItemProps &
    (
        | {
              kind: 'account';
              account: Account;
              tokens: TokenInfo[];
              selected: boolean;
              group: AccountGroup;
          }
        | { kind: 'folder'; folder: AccountFolder; isExpanded: boolean }
        | { kind: 'divider'; id: string }
        | { kind: 'hidden' }
        | { kind: 'skeleton' }
    );

type AccountsListProps = {
    visibility: AccountVisibility;
    scrollElementRef: RefObject<HTMLDivElement | null>;
    scrollSentinels: ReactNode;
};

export const AccountsList = memo((props: AccountsListProps) => {
    const { scrollElementRef, scrollSentinels, visibility } = props;
    const folders = useSelector(selectAccountFolders);
    const looseAccountKeys = useSelector(selectLooseAccountKeys);
    const hiddenAccountKeys = useSelector(selectHiddenAccountKeys);
    const evmAccounts = useSelector(selectEvmAccountsByKey);
    const [isHiddenExpanded, setIsHiddenExpanded] = useState(false);
    const [collapsedFolders, setCollapsedFolders] = useState<string[]>([]);

    const coinjoinIsPreloading = useSelector(selectCoinjoinIsPreloading);
    const params = useSelector(selectRouterParams) as RouteParams;
    const routerApp = useSelector(selectRouterApp);

    const { isSidebarCollapsed } = useResponsiveContext();
    const filters = useAccountSearch();
    const searchString = isSidebarCollapsed ? undefined : filters.searchString;
    const coinFilter = isSidebarCollapsed ? undefined : filters.coinFilter;
    const { results } = useAccountSearchResults(searchString, coinFilter);
    const discoveryStatus = useSelector(selectDiscoveryOverallStatus);
    const discoveryInProgress = discoveryStatus?.status === 'loading';
    const isPreloadingSkeletonShown =
        coinjoinIsPreloading && !searchString && !coinFilter?.length && visibility !== 'hidden';

    const items: AccountsListItem[] = [];
    const isSearching = !!searchString?.trim();
    const isFiltering = isSearching || !!coinFilter?.length || visibility !== 'all';
    const byKey = new Map(results.map(item => [item.account.key, item]));
    const separateGroup = (id: string) => {
        if (items.length && !isFiltering && !isSidebarCollapsed) {
            items.push({ kind: 'divider', id, height: 1 });
        }
    };
    const addAccounts = (keys: AccountKey[], group: AccountGroup) => {
        for (const key of keys) {
            const item = byKey.get(key);
            if (item)
                items.push({
                    kind: 'account',
                    account: item.account,
                    tokens: item.tokens,
                    selected: item.members.some(({ account }) =>
                        isAccountSelected({ account, routerApp, params }),
                    ),
                    group,
                    height: ESTIMATED_SECTION_HEIGHT,
                });
        }
    };

    if (visibility !== 'hidden') {
        const collapsed = new Set(collapsedFolders);
        for (const folder of folders) {
            separateGroup(folder.id);
            const isExpanded = isSidebarCollapsed || !collapsed.has(folder.id);
            if (!isFiltering) items.push({ kind: 'folder', folder, isExpanded, height: 40 });
            if (isExpanded || isFiltering) {
                addAccounts(folder.accountKeys, 'folder');
            }
        }
        if (looseAccountKeys.length) separateGroup('loose');
        addAccounts(looseAccountKeys, 'loose');
    }

    const showHiddenRows = isSearching || visibility === 'hidden';
    const matchingHiddenKeys = hiddenAccountKeys.filter(key => byKey.has(key));
    if (!isSidebarCollapsed && visibility !== 'visible' && matchingHiddenKeys.length > 0) {
        separateGroup('hidden');
        if (!showHiddenRows) items.push({ kind: 'hidden', height: 40 });
        if (isHiddenExpanded || showHiddenRows) addAccounts(matchingHiddenKeys, 'hidden');
    }

    if (isPreloadingSkeletonShown) {
        items.push({ kind: 'skeleton', height: ESTIMATED_SECTION_HEIGHT });
    }

    const visibleKeys = items.flatMap(item => (item.kind === 'account' ? item.account.key : []));
    const firstEvmKey = visibleKeys.find(key => evmAccounts.has(key));
    const evmNetworks =
        (firstEvmKey && evmAccounts.get(firstEvmKey)?.map(member => member.symbol)) || [];

    const getItemKey = (item: AccountsListItem) => {
        if (item.kind === 'divider') return `divider-${item.id}`;
        if (item.kind === 'folder') return item.folder.id;
        if (item.kind === 'hidden') return 'hidden-accounts';

        return item.kind === 'account' ? item.account.key : SKELETON_ITEM_KEY;
    };

    const renderItem = (item: AccountsListItem) => {
        switch (item.kind) {
            case 'divider':
                return <Divider margin={0} color="surfaceBorderSunken" />;
            case 'folder': {
                const { folder, isExpanded } = item;

                return (
                    <AccountFolderRow
                        folder={folder}
                        isExpanded={isExpanded}
                        isSelected={params?.folderId === folder.id}
                        onToggle={() =>
                            setCollapsedFolders(ids =>
                                isExpanded
                                    ? [...ids, folder.id]
                                    : ids.filter(id => id !== folder.id),
                            )
                        }
                    />
                );
            }
            case 'hidden':
                return (
                    <AccountFolderRow
                        hiddenCount={matchingHiddenKeys.length}
                        isExpanded={isHiddenExpanded}
                        onToggle={() => setIsHiddenExpanded(expanded => !expanded)}
                    />
                );
            case 'account': {
                const { account, tokens, selected } = item;
                const isHidden = item.group === 'hidden';
                const nested =
                    !isSidebarCollapsed &&
                    (isHidden ? !showHiddenRows : item.group === 'folder' && !isFiltering);

                const row = (
                    <AccountSection account={account} tokens={tokens} selected={selected} />
                );
                const section =
                    account.key === firstEvmKey ? (
                        <EvmAccountTip networks={evmNetworks}>{row}</EvmAccountTip>
                    ) : (
                        row
                    );

                if (isHidden && showHiddenRows) {
                    return (
                        <Row data-testid="@account-menu/hidden-account">
                            <Tooltip content={<Translation id="TR_HIDDEN" />}>
                                <Icon as={EyeSlashIcon} size={16} priority="secondary" />
                            </Tooltip>
                            <Box flex="1" minWidth={0}>
                                {section}
                            </Box>
                        </Row>
                    );
                }

                return (
                    <Box
                        padding={{ left: nested ? 16 : 0 }}
                        data-testid={isHidden ? '@account-menu/hidden-account' : undefined}
                    >
                        {section}
                    </Box>
                );
            }
            case 'skeleton':
                return <AccountItemSkeleton />;
            default:
                return exhaustive(item);
        }
    };

    if (items.length > 0) {
        return (
            <VirtualizedList
                ref={scrollElementRef}
                items={items}
                renderItem={renderItem}
                getItemKey={getItemKey}
                scrollSentinels={scrollSentinels}
                listHeight="100%"
                listMinHeight={0}
                padding={LIST_PADDING}
                gap={SECTION_GAP}
                overscan={OVERSCAN_SECTION_COUNT}
                // A section is measured rather than sized, and both its height and the scroll
                // position have to survive the list changing under an open sidebar.
                resetItemHeightsOnItemsChange={false}
                resetScrollOnItemsChange={false}
                measureItems
            />
        );
    }

    if (discoveryInProgress) {
        return <AccountItemSkeleton />;
    }

    if (isSidebarCollapsed) return <AccountsMenuNotice />;

    if (!isFiltering) return null;

    return (
        <AccountsMenuNotice>
            <Translation id="TR_ACCOUNT_SEARCH_NO_RESULTS" />
        </AccountsMenuNotice>
    );
});
