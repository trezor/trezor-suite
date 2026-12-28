import { useEffect, useMemo, useRef, useState } from 'react';

import { Translation, useTranslation } from '@suite/intl';
import { findAnchorTransactionPage, selectRouterAnchor } from '@suite/router';
import { getTxsPerPage } from '@suite-common/suite-utils';
import { notificationsActions } from '@suite-common/toast-notifications';
import { hasNetworkPotentialFraudTransactions } from '@suite-common/token-definitions';
import { type TokenAddress } from '@suite-common/tokens';
import { getNetworkType } from '@suite-common/wallet-config';
import {
    selectCommonSuspiciousTransactionsFilter,
    selectEnabledNetworks,
    selectIsAccountTransactionPhishing,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import {
    getDirectRpcHistoryState,
    getOlderHistoryFrom,
    isPending,
} from '@suite-common/wallet-utils';
import { Button, Card, Column, Row, Text, TextButton } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { DashboardSection } from '#src/components/dashboard/DashboardSection';
import { Pagination } from '#src/components/wallet/Pagination';
import { useSelector } from '#src/hooks/suite/useSelector';
import {
    type TransactionFilter,
    isTransactionSearchActive,
} from '#src/utils/wallet/transactionFilters';

import { EmptyListMessage } from './EmptyListMessage';
import { LoadOlderHistory } from './LoadOlderHistory';
import { TransactionListActions } from './TransactionListActions/TransactionListActions';
import { TransactionListBody } from './TransactionListBody';
import { TransactionFilterChips } from './TransactionSearch/TransactionFilterChips';
import { TransactionSearchBar } from './TransactionSearch/TransactionSearchBar';
import {
    type TransactionFilterAccountGroup,
    useTransactionFilterOptions,
} from './TransactionSearch/useTransactionFilterOptions';
import { createTransactionAccountFinder } from './createTransactionAccountFinder';
import { useAccountsTransactions } from './useAccountsTransactions';
import { useTransactionSearch } from './useTransactionSearch';
import { useTransactionSearchPrefill } from './useTransactionSearchPrefill';

// Block heights of different chains cannot be compared, and neither can their page sizes, so a
// list across networks has a page size of its own.
const CROSS_NETWORK_TXS_PER_PAGE = 25;

type LoadFailedMessageProps = {
    onRetry: () => void;
};

const LoadFailedMessage = ({ onRetry }: LoadFailedMessageProps) => (
    <Card data-testid="@transactions/load-failed">
        <Column alignItems="center" gap={12}>
            <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                <Translation id="TR_GENERIC_ERROR_TITLE" />
            </Text>
            <Button size="small" intent="neutral" priority="secondary" onClick={onRetry}>
                <Translation id="TR_RETRY" />
            </Button>
        </Column>
    </Card>
);

type MultiAccountTransactionListProps = {
    accounts: readonly Account[];
    /**
     * The network all the accounts are on. Leave it out for accounts of several networks: the
     * list is then ordered by time, and one suspicious-transactions choice covers every network.
     */
    symbol?: NetworkSymbol;
    contractAddress?: TokenAddress;
    isAccountShown?: boolean;
    /** A fee is bumped from its account's own screen, so leave it off anywhere else. */
    isBumpFeeAllowed?: boolean;
    isExportable?: boolean;
    /** Names the file of an export across accounts; one account's export is named after it. */
    exportName?: string;
    knownTotal?: number;
    /** More accounts are still being discovered, so an empty list is not the final word. */
    areAccountsLoading?: boolean;
    onTransactionDetailOpen?: (transaction: WalletAccountTransaction) => void;
    /** Offered in the Account filter instead of one entry per network account. */
    accountGroups?: readonly TransactionFilterAccountGroup[];
    /** Filters the list opens with, e.g. one account when it is reached from that account. */
    initialFilters?: TransactionFilter[];
    /** Called whenever the search text or a filter changes. */
    onSearchChange?: () => void;
    /** Called with the filters whenever they change. */
    onFiltersChange?: (filters: TransactionFilter[]) => void;
    'data-testid'?: string;
};

/** Mount it with a `key` made of the account keys, so its state resets when the accounts change. */
export const MultiAccountTransactionList = ({
    accounts,
    symbol,
    contractAddress,
    isAccountShown = true,
    isBumpFeeAllowed = false,
    isExportable = false,
    exportName,
    knownTotal,
    areAccountsLoading = false,
    onTransactionDetailOpen,
    accountGroups,
    initialFilters,
    onSearchChange,
    onFiltersChange,
    'data-testid': dataTestId = '@transactions/multi-account',
}: MultiAccountTransactionListProps) => {
    const sectionRef = useRef<HTMLDivElement>(null);
    const { dispatch } = useServices(injectDispatch);
    const { translationString } = useTranslation();

    const accountKeys = useMemo(() => accounts.map(account => account.key), [accounts]);
    const [currentPage, setCurrentPage] = useState(1);
    const perPage =
        symbol === undefined ? CROSS_NETWORK_TXS_PER_PAGE : getTxsPerPage(getNetworkType(symbol));
    const order = symbol === undefined ? 'time' : 'blockHeight';
    const anchor = useSelector(selectRouterAnchor);
    const [searchQuery, setSearchQuery] = useState('');
    const [filters, setFilters] = useState<TransactionFilter[]>(initialFilters ?? []);
    const isSearching = isTransactionSearchActive(filters, searchQuery);
    const filterOptions = useTransactionFilterOptions({
        accounts,
        accountGroups,
        isAssetOffered: contractAddress === undefined,
    });

    const handleSearchQueryChange = (query: string) => {
        onSearchChange?.();
        setCurrentPage(1);
        setSearchQuery(query);
    };

    const handleFiltersChange = (nextFilters: TransactionFilter[]) => {
        onSearchChange?.();
        onFiltersChange?.(nextFilters);
        setCurrentPage(1);
        setFilters(nextFilters);
    };

    const clearSearch = () => {
        onSearchChange?.();
        onFiltersChange?.([]);
        setCurrentPage(1);
        setFilters([]);
        setSearchQuery('');
    };

    useTransactionSearchPrefill({ isSearchable: true, onPrefill: handleSearchQueryChange });

    const showSearchFailed = () =>
        dispatch(
            notificationsActions.addToast({
                type: 'error',
                error: translationString('TR_SEARCH_FAIL'),
            }),
        );

    // A list across networks offers one choice for every enabled network, not only for those the
    // wallet has accounts on so far, so the choice does not change as discovery finds more.
    const enabledNetworkSymbols = useSelector(selectEnabledNetworks);
    const networkSymbols = symbol === undefined ? enabledNetworkSymbols : [symbol];
    const isHidingSuspicious = useSelector(
        state =>
            selectCommonSuspiciousTransactionsFilter(
                state,
                networkSymbols.filter(hasNetworkPotentialFraudTransactions),
            ) === 'hideSuspicious',
    );
    const isAccountTransactionPhishing = useSelector(selectIsAccountTransactionPhishing);

    const isTransactionShown = useMemo(() => {
        if (!isHidingSuspicious) return undefined;

        const findTransactionAccount = createTransactionAccountFinder(accounts);

        return (transaction: WalletAccountTransaction) => {
            const account = findTransactionAccount(transaction);

            return account === undefined || !isAccountTransactionPhishing(account.key, transaction);
        };
    }, [isHidingSuspicious, accounts, isAccountTransactionPhishing]);

    const {
        transactions: loadedTransactions,
        isComplete,
        isLoading,
        isFailed,
        retry,
    } = useAccountsTransactions({
        accountKeys,
        contractAddress,
        page: currentPage,
        perPage,
        order,
        isAllRequested: !!anchor || isSearching,
        onError: isSearching ? showSearchFailed : undefined,
    });

    const transactions = useMemo(
        () =>
            isTransactionShown ? loadedTransactions.filter(isTransactionShown) : loadedTransactions,
        [isTransactionShown, loadedTransactions],
    );
    const confirmedTransactions = useMemo(
        () => transactions.filter(transaction => !isPending(transaction)),
        [transactions],
    );

    // A link to one transaction (e.g. from a notification) loads everything and opens its page.
    const anchorPage = useMemo(
        () => (anchor ? findAnchorTransactionPage(confirmedTransactions, perPage, anchor) : null),
        [anchor, confirmedTransactions, perPage],
    );

    useEffect(() => {
        if (anchorPage !== null) {
            setCurrentPage(anchorPage);
        }
    }, [anchorPage]);

    const searchedTransactions = useTransactionSearch({
        accounts,
        transactions,
        searchQuery,
        filters,
        order,
    });
    const isSearchPending = !isComplete && !isFailed && searchedTransactions.length === 0;

    const pendingTxs = useMemo(
        () => searchedTransactions.filter(isPending),
        [searchedTransactions],
    );
    // A token's transfers are sparse in the history, so while it loads, a short page is the end of
    // what was found, not a sign of a next page; only a full last page is.
    const isLastPageFull =
        confirmedTransactions.length > 0 && confirmedTransactions.length % perPage === 0;
    const hasNextPage = !isComplete && (contractAddress === undefined || isLastPageFull);
    const loadedTotalItems = isComplete
        ? confirmedTransactions.length
        : Math.max(confirmedTransactions.length + (hasNextPage ? perPage : 0), knownTotal ?? 0);
    const totalItems = isSearching
        ? searchedTransactions.length - pendingTxs.length
        : loadedTotalItems;

    // Pages counted while loading can turn out not to exist, so the list falls back to the last
    // page there is rather than showing an empty one.
    const pageCount = Math.max(1, Math.ceil(totalItems / perPage));
    const shownPage = Math.min(currentPage, pageCount);

    // The clamp is kept in state too, so a page count that grows again later does not take the
    // list back to the page that went away.
    useEffect(() => {
        setCurrentPage(page => Math.min(page, pageCount));
    }, [pageCount]);

    const confirmedTxs = useMemo(
        () =>
            searchedTransactions
                .filter(transaction => !isPending(transaction))
                .slice((shownPage - 1) * perPage, shownPage * perPage),
        [searchedTransactions, shownPage, perPage],
    );

    const onPageSelected = (page: number) => {
        setCurrentPage(page);
        sectionRef.current?.scrollIntoView();
    };

    // A direct-RPC backend only scans a recent window of blocks, so an empty list there means no
    // recent transactions rather than none at all, and the window is still pending until scanned.
    const hasOlderHistory = accounts.some(account => getOlderHistoryFrom(account) !== undefined);
    const isHistoryUnscanned = accounts.some(
        account => getDirectRpcHistoryState(account) === 'unscanned',
    );

    const getCustomNoTransactions = () => {
        if (isFailed || transactions.length > 0) return undefined;

        if (loadedTransactions.length > 0) {
            return <EmptyListMessage id="TR_NO_VISIBLE_TRANSACTIONS" />;
        }

        return (
            <EmptyListMessage
                id={hasOlderHistory ? 'TR_NO_RECENT_TRANSACTIONS' : 'TR_NO_TRANSACTIONS_YET'}
            />
        );
    };

    return (
        <Column gap={24}>
            <Column gap={12}>
                <TransactionSearchBar
                    options={filterOptions}
                    filters={filters}
                    searchQuery={searchQuery}
                    onFiltersChange={handleFiltersChange}
                    onSearchQueryChange={handleSearchQueryChange}
                />
                <Row justifyContent="space-between" gap={16} flexWrap="wrap">
                    <TransactionFilterChips
                        options={filterOptions}
                        filters={filters}
                        onFiltersChange={handleFiltersChange}
                    />
                    {isSearching && (
                        <TextButton
                            size="small"
                            onClick={clearSearch}
                            data-testid="@wallet/accounts/search/clear-all"
                        >
                            <Translation id="TR_CLEAR_ALL" />
                        </TextButton>
                    )}
                </Row>
            </Column>
            <DashboardSection
                ref={sectionRef}
                heading={<Translation id="TR_ALL_TRANSACTIONS" />}
                actions={
                    <TransactionListActions
                        accounts={accounts}
                        symbols={networkSymbols}
                        searchQuery={searchQuery}
                        setSearch={handleSearchQueryChange}
                        setSelectedPage={setCurrentPage}
                        filters={filters}
                        walletName={exportName}
                        isExportable={isExportable}
                        isSearchable={false}
                    />
                }
                data-testid={dataTestId}
            >
                <Column gap={32} padding={{ top: 16 }}>
                    <TransactionListBody
                        isLoading={
                            (isSearching ? isSearchPending : isLoading) ||
                            isHistoryUnscanned ||
                            (areAccountsLoading && transactions.length === 0)
                        }
                        hasNoSearchResults={
                            !isFailed &&
                            isSearching &&
                            transactions.length > 0 &&
                            searchedTransactions.length === 0
                        }
                        pendingTxs={pendingTxs}
                        confirmedTxs={confirmedTxs}
                        accounts={accounts}
                        order={order}
                        customNoTransactions={getCustomNoTransactions()}
                        isAccountShown={isAccountShown}
                        isBumpFeeAllowed={isBumpFeeAllowed}
                        onTransactionDetailOpen={onTransactionDetailOpen}
                    />
                    {isFailed && <LoadFailedMessage onRetry={retry} />}
                    <LoadOlderHistory accounts={accounts} />
                    {totalItems > perPage && (
                        <Pagination
                            currentPage={shownPage}
                            perPage={perPage}
                            totalItems={totalItems}
                            onPageSelected={onPageSelected}
                            explicitNavigation
                        />
                    )}
                </Column>
            </DashboardSection>
        </Column>
    );
};
