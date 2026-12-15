import { type ReactNode, type RefObject, memo, useCallback, useMemo } from 'react';

import { getDefaultAccountLabel } from '@suite/account';
import { selectCoinjoinIsPreloading } from '@suite/coinjoin';
import { Translation, useTranslation } from '@suite/intl';
import { selectAccountLabelsLegacy } from '@suite/metadata';
import { type RouteParams, selectRouterApp, selectRouterParams } from '@suite/router';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { selectAccountsWithSuiteSyncLabel } from '@suite-common/suite-sync';
import { type DeviceKey } from '@suite-common/suite-types';
import { selectTokenDefinitions } from '@suite-common/token-definitions';
import { getAccountShownTokens, selectAllAccountsToList } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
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
import { isAccountSelected } from './isAccountSelected';

const SECTION_GAP = 4;
const OVERSCAN_SECTION_COUNT = 8;

// Keep the account focus rings inside the scroll viewport.
const LIST_PADDING = { horizontal: 8, bottom: 20 } as const;

// Every section is measured once it mounts; this is only the starting guess used to size the
// scrollbar for sections that have not been rendered yet. A plain account row is 58px tall.
const ESTIMATED_SECTION_HEIGHT = 58;

const SKELETON_ITEM_KEY = 'coinjoin-preloading-skeleton';

type AccountsListItem = BaseItemProps &
    (
        | {
              kind: 'account';
              account: Account;
              tokens: TokenInfo[];
          }
        | { kind: 'skeleton' }
    );

type AccountsListProps = {
    deviceKey: DeviceKey | undefined;
    scrollElementRef: RefObject<HTMLDivElement | null>;
    scrollSentinels: ReactNode;
};

export const AccountsList = memo((props: AccountsListProps) => {
    const { deviceKey, scrollElementRef, scrollSentinels } = props;
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const baseAccounts = useSelector(state => selectAllAccountsToList(state, deviceKey));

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
    const discoveryStatus = useSelector(state => selectDiscoveryOverallStatus(state, deviceKey));
    const discoveryInProgress = discoveryStatus?.status === 'loading';
    const tokenDefinitions = useSelector(selectTokenDefinitions);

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

    const isPreloadingSkeletonShown = coinjoinIsPreloading && !searchString && !coinFilter;

    const items = useMemo((): AccountsListItem[] => {
        const accountItems = filteredAccounts.map(({ account, tokens }): AccountsListItem => ({
            kind: 'account',
            account,
            tokens,
            height: ESTIMATED_SECTION_HEIGHT,
        }));

        if (isPreloadingSkeletonShown) {
            return [...accountItems, { kind: 'skeleton', height: ESTIMATED_SECTION_HEIGHT }];
        }

        return accountItems;
    }, [filteredAccounts, isPreloadingSkeletonShown]);

    // Keying by account makes a measured section height survive searching and reordering.
    const getItemKey = useCallback(
        (item: AccountsListItem) =>
            item.kind === 'account' ? item.account.key : SKELETON_ITEM_KEY,
        [],
    );

    const renderItem = useCallback(
        (item: AccountsListItem) => {
            switch (item.kind) {
                case 'account': {
                    const { account, tokens } = item;
                    const selected = isAccountSelected({ account, routerApp, params });

                    return <AccountSection account={account} tokens={tokens} selected={selected} />;
                }
                case 'skeleton':
                    return <AccountItemSkeleton />;
                default:
                    return exhaustive(item);
            }
        },
        [params, routerApp],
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
