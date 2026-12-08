import { type ReactNode, type RefObject, memo, useCallback, useMemo, useState } from 'react';

import { getDefaultAccountLabel, selectSelectedDeviceHiddenAccountIds } from '@suite/account';
import { selectCoinjoinIsPreloading } from '@suite/coinjoin';
import { Translation, useTranslation } from '@suite/intl';
import { selectAccountLabelsLegacy } from '@suite/metadata';
import { type RouteParams, selectRouterParams } from '@suite/router';
import { selectSelectedDevice } from '@suite-common/device';
import { getIsAccountHidden, selectAccountsWithSuiteSyncLabel } from '@suite-common/suite-sync';
import { selectTokenDefinitions } from '@suite-common/token-definitions';
import { getAccountShownTokens, selectAllAccountsToList } from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { accountSearchFn, getAccountTypeName } from '@suite-common/wallet-utils';
import { type TokenInfo } from '@trezor/blockchain-link-types';
import { type BaseItemProps, VirtualizedList } from '@trezor/components';
import { exhaustive } from '@trezor/type-utils';

import { useAccountSearch } from '#src/hooks/suite/useAccountSearch';
import { useSelector } from '#src/hooks/suite/useSelector';
import { useResponsiveContext } from '#src/support/suite/ResponsiveContext';
import { selectDiscoveryOverallStatus } from '#src/utils/wallet/selectDiscoveryOverallStatus';

import { AccountItemSkeleton } from './AccountItemSkeleton';
import { AccountSection } from './AccountSection';
import { AccountsMenuNotice } from './AccountsMenuNotice';
import { HiddenAccountsToggle } from './HiddenAccountsToggle';

const SECTION_GAP = 4;
const OVERSCAN_SECTION_COUNT = 8;

// Keep the account focus rings inside the scroll viewport.
const LIST_PADDING = { horizontal: 8, bottom: 20 } as const;

// Every section is measured once it mounts; this is only the starting guess used to size the
// scrollbar for sections that have not been rendered yet. A plain account row is 58px tall.
const ESTIMATED_SECTION_HEIGHT = 58;

const SKELETON_ITEM_KEY = 'coinjoin-preloading-skeleton';
const HIDDEN_ACCOUNTS_TOGGLE_ITEM_KEY = 'hidden-accounts-toggle';

type AccountsListItem = BaseItemProps &
    (
        | {
              kind: 'account';
              account: Account;
              tokens: TokenInfo[];
              isHidden: boolean;
          }
        | { kind: 'skeleton' }
        | { kind: 'hidden-accounts-toggle'; hiddenAccountCount: number; isExpanded: boolean }
    );

type AccountsListAccountItem = Extract<AccountsListItem, { kind: 'account' }>;

const isRoutedAccount = (account: Account, params: RouteParams) =>
    account.symbol === params?.symbol &&
    account.accountType === params.accountType &&
    account.index === params.accountIndex;

type AccountsListProps = {
    scrollElementRef: RefObject<HTMLDivElement | null>;
    scrollSentinels: ReactNode;
};

export const AccountsList = memo(({ scrollElementRef, scrollSentinels }: AccountsListProps) => {
    const device = useSelector(selectSelectedDevice);
    const baseAccounts = useSelector(selectAllAccountsToList);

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

    const { translationString } = useTranslation();
    const { isSidebarCollapsed } = useResponsiveContext();
    const { coinFilter, searchString } = useAccountSearch();
    const discoveryStatus = useSelector(selectDiscoveryOverallStatus);
    const discoveryInProgress = discoveryStatus?.status === 'loading';
    const tokenDefinitions = useSelector(selectTokenDefinitions);
    // shallowEqual sees no keys on a Set, so it would never notice the hidden accounts change.
    const hiddenAccountIds = useSelector(selectSelectedDeviceHiddenAccountIds, Object.is);
    const [areHiddenAccountsExpanded, setAreHiddenAccountsExpanded] = useState(false);

    // The section opens whenever the user comes to a hidden account, so its row stays visible and
    // highlighted; the user can still collapse it while there.
    const routedHiddenAccountKey =
        accounts.find(
            account =>
                isRoutedAccount(account, params) && getIsAccountHidden(account, hiddenAccountIds),
        )?.key ?? null;
    const [prevRoutedHiddenAccountKey, setPrevRoutedHiddenAccountKey] = useState<AccountKey | null>(
        null,
    );

    if (routedHiddenAccountKey !== prevRoutedHiddenAccountKey) {
        setPrevRoutedHiddenAccountKey(routedHiddenAccountKey);

        if (routedHiddenAccountKey !== null) {
            setAreHiddenAccountsExpanded(true);
        }
    }

    const filteredAccounts = useMemo(
        () =>
            accounts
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
                        accountLabel,
                        searchableTokens: tokens,
                        accountTypeName: accountTypeTranslationId
                            ? translationString(accountTypeTranslationId)
                            : undefined,
                    });
                }),
        [
            accounts,
            searchString,
            coinFilter,
            accountLegacyLabels,
            tokenDefinitions,
            translationString,
        ],
    );

    // The coin filter is a list, empty while no coin is picked.
    const isFiltering = !!searchString || coinFilter.length > 0;
    const isPreloadingSkeletonShown = coinjoinIsPreloading && !isFiltering;

    const items = useMemo((): AccountsListItem[] => {
        const toAccountItem = ({
            account,
            tokens,
        }: (typeof filteredAccounts)[number]): AccountsListAccountItem => ({
            kind: 'account',
            account,
            tokens,
            isHidden: getIsAccountHidden(account, hiddenAccountIds),
            height: ESTIMATED_SECTION_HEIGHT,
        });

        const accountItems = filteredAccounts.map(toAccountItem);
        const shownAccountItems = accountItems.filter(item => !item.isHidden);
        const hiddenAccountItems = accountItems.filter(item => item.isHidden);

        const listItems: AccountsListItem[] = [...shownAccountItems];

        if (isPreloadingSkeletonShown) {
            listItems.push({ kind: 'skeleton', height: ESTIMATED_SECTION_HEIGHT });
        }

        // The collapsed sidebar has no room for the toggle, so it leaves hidden accounts out.
        if (hiddenAccountItems.length === 0 || isSidebarCollapsed) {
            return listItems;
        }

        // A search or coin filter looks through hidden accounts too, and lists their matches
        // without the toggle, which could not collapse them.
        if (isFiltering) {
            listItems.push(...hiddenAccountItems);

            return listItems;
        }

        listItems.push({
            kind: 'hidden-accounts-toggle',
            hiddenAccountCount: hiddenAccountItems.length,
            isExpanded: areHiddenAccountsExpanded,
            height: ESTIMATED_SECTION_HEIGHT,
        });

        if (areHiddenAccountsExpanded) {
            listItems.push(...hiddenAccountItems);
        }

        return listItems;
    }, [
        filteredAccounts,
        hiddenAccountIds,
        isPreloadingSkeletonShown,
        isSidebarCollapsed,
        isFiltering,
        areHiddenAccountsExpanded,
    ]);

    // Keying by account makes a measured section height survive searching and reordering.
    const getItemKey = useCallback((item: AccountsListItem) => {
        switch (item.kind) {
            case 'account':
                return item.account.key;
            case 'skeleton':
                return SKELETON_ITEM_KEY;
            case 'hidden-accounts-toggle':
                return HIDDEN_ACCOUNTS_TOGGLE_ITEM_KEY;
            default:
                return exhaustive(item);
        }
    }, []);

    const renderItem = useCallback(
        (item: AccountsListItem) => {
            switch (item.kind) {
                case 'account': {
                    const { account, tokens, isHidden } = item;
                    const selected = isRoutedAccount(account, params);

                    return (
                        <AccountSection
                            account={account}
                            tokens={tokens}
                            selected={selected}
                            isHidden={isHidden}
                        />
                    );
                }
                case 'skeleton':
                    return <AccountItemSkeleton />;
                case 'hidden-accounts-toggle':
                    return (
                        <HiddenAccountsToggle
                            hiddenAccountCount={item.hiddenAccountCount}
                            isExpanded={item.isExpanded}
                            onToggle={() => setAreHiddenAccountsExpanded(isExpanded => !isExpanded)}
                        />
                    );
                default:
                    return exhaustive(item);
            }
        },
        [params],
    );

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

    if (!searchString) return null;

    return (
        <AccountsMenuNotice>
            <Translation id="TR_ACCOUNT_SEARCH_NO_RESULTS" />
        </AccountsMenuNotice>
    );
});
