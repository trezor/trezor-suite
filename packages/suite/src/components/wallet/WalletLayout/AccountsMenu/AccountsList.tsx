import { type ReactNode, type RefObject, memo, useMemo, useState } from 'react';

import { getDefaultAccountLabel } from '@suite/account';
import { selectCoinjoinIsPreloading } from '@suite/coinjoin';
import { Translation, useTranslation } from '@suite/intl';
import { selectAccountLabelsLegacy } from '@suite/metadata';
import { type RouteParams, selectRouterApp, selectRouterParams } from '@suite/router';
import { selectSelectedDevice } from '@suite-common/device';
import { selectAccountsWithSuiteSyncLabel } from '@suite-common/suite-sync';
import { selectTokenDefinitions } from '@suite-common/token-definitions';
import { getAccountShownTokens, selectAllAccountsToList } from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { accountSearchFn, getAccountTypeName } from '@suite-common/wallet-utils';
import { type TokenInfo } from '@trezor/blockchain-link-types';
import { type BaseItemProps, Box, Icon, Row, Tooltip, VirtualizedList } from '@trezor/components';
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

import { AccountFolderRow } from './AccountFolderRow';
import { AccountItemSkeleton } from './AccountItemSkeleton';
import { AccountSection } from './AccountSection';
import { type AccountVisibility } from './AccountsMenu';
import { AccountsMenuNotice } from './AccountsMenuNotice';
import { isAccountSelected } from './isAccountSelected';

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
              group: AccountGroup;
          }
        | { kind: 'folder'; folder: AccountFolder; isExpanded: boolean }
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
    const device = useSelector(selectSelectedDevice);
    const baseAccounts = useSelector(selectAllAccountsToList);
    const folders = useSelector(selectAccountFolders);
    const looseAccountKeys = useSelector(selectLooseAccountKeys);
    const hiddenAccountKeys = useSelector(selectHiddenAccountKeys);
    const [isHiddenExpanded, setIsHiddenExpanded] = useState(false);
    const [collapsedFolders, setCollapsedFolders] = useState<string[]>([]);

    const coinjoinIsPreloading = useSelector(selectCoinjoinIsPreloading);
    const accountLegacyLabels = useSelector(selectAccountLabelsLegacy);

    const accounts = useSelector(state =>
        selectAccountsWithSuiteSyncLabel(
            state,
            baseAccounts,
            device?.state?.staticSessionId ?? null,
        ),
    );
    const params = useSelector(selectRouterParams) as RouteParams;
    const routerApp = useSelector(selectRouterApp);

    const { translationString } = useTranslation();
    const { isSidebarCollapsed } = useResponsiveContext();
    const { coinFilter, searchString } = useAccountSearch();
    const discoveryStatus = useSelector(selectDiscoveryOverallStatus);
    const discoveryInProgress = discoveryStatus?.status === 'loading';
    const tokenDefinitions = useSelector(selectTokenDefinitions);

    const filteredAccounts = useMemo(() => {
        const hidden = new Set(hiddenAccountKeys);

        return accounts
            .map(account => {
                const tokens = getAccountShownTokens(
                    account,
                    tokenDefinitions[account.symbol]?.coin,
                );

                return { account, tokens };
            })
            .filter(({ account, tokens }) => {
                const { key } = account;

                if (!searchString && !coinFilter) {
                    return true;
                }

                const accountLabel =
                    account.label ??
                    (Object.hasOwn(accountLegacyLabels, key)
                        ? accountLegacyLabels[key]
                        : getDefaultAccountLabel(translationString, account)) ??
                    '';

                // Mirror the account type badge, which is hidden for normal accounts.
                const accountTypeTranslationId =
                    account.accountType === 'normal'
                        ? null
                        : getAccountTypeName({
                              path: account.path,
                              accountType: account.accountType,
                              networkType: account.networkType,
                          });

                return accountSearchFn(account, searchString, {
                    coinsFilter: coinFilter,
                    accountLabel: hidden.has(key)
                        ? `${accountLabel} ${translationString('TR_HIDDEN')}`
                        : accountLabel,
                    searchableTokens: tokens,
                    accountTypeName: accountTypeTranslationId
                        ? translationString(accountTypeTranslationId)
                        : undefined,
                });
            });
    }, [
        accounts,
        hiddenAccountKeys,
        searchString,
        coinFilter,
        accountLegacyLabels,
        tokenDefinitions,
        translationString,
    ]);

    const isPreloadingSkeletonShown =
        coinjoinIsPreloading && !searchString && !coinFilter.length && visibility !== 'hidden';

    const items: AccountsListItem[] = [];
    const byKey = new Map(filteredAccounts.map(item => [item.account.key, item]));
    const addAccounts = (keys: AccountKey[], group: AccountGroup) => {
        for (const key of keys) {
            const item = byKey.get(key);
            if (item)
                items.push({
                    kind: 'account',
                    ...item,
                    group,
                    height: ESTIMATED_SECTION_HEIGHT,
                });
        }
    };

    const isSearching = !!searchString?.trim();
    const isFiltering = isSearching || coinFilter.length > 0 || visibility !== 'all';
    if (visibility !== 'hidden') {
        const collapsed = new Set(collapsedFolders);
        for (const folder of folders) {
            const isExpanded = isSidebarCollapsed || !collapsed.has(folder.id);
            if (!isFiltering) items.push({ kind: 'folder', folder, isExpanded, height: 40 });
            if (isExpanded || isFiltering) {
                addAccounts(folder.accountKeys, 'folder');
            }
        }
        addAccounts(looseAccountKeys, 'loose');
    }

    const showHiddenRows = isSearching || visibility === 'hidden';
    const matchingHiddenKeys = hiddenAccountKeys.filter(key => byKey.has(key));
    if (!isSidebarCollapsed && visibility !== 'visible' && matchingHiddenKeys.length > 0) {
        if (!showHiddenRows) items.push({ kind: 'hidden', height: 40 });
        if (isHiddenExpanded || showHiddenRows) addAccounts(matchingHiddenKeys, 'hidden');
    }

    if (isPreloadingSkeletonShown) {
        items.push({ kind: 'skeleton', height: ESTIMATED_SECTION_HEIGHT });
    }

    const getItemKey = (item: AccountsListItem) => {
        if (item.kind === 'folder') return item.folder.id;
        if (item.kind === 'hidden') return 'hidden-accounts';

        return item.kind === 'account' ? item.account.key : SKELETON_ITEM_KEY;
    };

    const renderItem = (item: AccountsListItem) => {
        switch (item.kind) {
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
                const { account, tokens } = item;
                const selected = isAccountSelected({ account, routerApp, params });
                const isHidden = item.group === 'hidden';
                const nested =
                    !isSidebarCollapsed &&
                    (isHidden ? !showHiddenRows : item.group === 'folder' && !isFiltering);

                const section = (
                    <AccountSection account={account} tokens={tokens} selected={selected} />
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

    if (!device) {
        return null;
    }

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
