import { type JSX, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshControl } from 'react-native';
import { useSelector } from 'react-redux';

import { FlashList } from '@shopify/flash-list';

import { getTxsPerPage } from '@suite-common/suite-utils';
import { TokenMetadataProvider } from '@suite-common/token';
import { type TokenAddress } from '@suite-common/tokens';
import {
    type AccountsRootState,
    type TransactionsRootState,
    fetchTransactionsPageThunk,
    selectAccountTransactionsCount,
    selectAccountTransactionsFetchStatus,
    selectAccountTransactionsWithNulls,
    selectAreAllAccountTransactionsLoaded,
    selectHistoryCoveredSince,
    selectIsPageAlreadyFetched,
    useDirectRpcHistoryState,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import {
    type MonthKey,
    getOlderHistoryFrom,
    groupTransactionsByDate,
    isPending,
} from '@suite-common/wallet-utils';
import {
    selectIsBlockchainInitialized,
    selectIsConnectAndBlockchainInitializationPending,
} from '@suite-native-app/app-init';
import { Box, useBannerAwareSafeAreaInsets, useScrollDivider } from '@suite-native/atoms';
import { useIsBottomInsetApplicable } from '@suite-native/navigation';
import {
    type TokensRootState,
    type WalletAccountTransaction,
    selectAccountStakeTypeTransactionsWithTokenTransfers,
    selectAccountYieldVaultTransactionsWithTokenTransfers,
} from '@suite-native/tokens';
import {
    OlderHistoryStatus,
    TransactionListEmptyState,
    TransactionListGroupTitle,
    TransactionListItem,
    TransactionsListFooter,
    getNextRequestedTransactionCount,
    getOlderHistoryPage,
    transactionsToTokenMetadataSources,
    useFetchMissingTransactionFiatRates,
    useRefreshAccounts,
} from '@suite-native/transactions';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';
import { exhaustive } from '@trezor/type-utils';
import { arrayPartition } from '@trezor/utils';

type EarnTransactionListItem = WalletAccountTransaction | MonthKey;

type EarnTransactionListFilter =
    { type: 'staking' } | { type: 'yield'; vaultContract: TokenAddress };

const YIELD_AUTO_FILL_PAGE_LIMIT = 4;

const sectionListContainerStyle = prepareNativeStyle(utils => ({
    paddingTop: utils.spacings.sp8,
}));

const listFooterStyle = prepareNativeStyle<{ insetBottom: number }>((utils, { insetBottom }) => ({
    paddingBottom: utils.spacings.sp32 + insetBottom,
}));

const sortKeysPendingFirst = (a: string, b: string) => {
    if (a === 'pending' && b === 'pending') return 0;
    if (a === 'pending') return -1;
    if (b === 'pending') return 1;

    const dateA = new Date(a);
    const dateB = new Date(b);

    return dateB.getTime() - dateA.getTime();
};

const sortPendingTransactions = (a: WalletAccountTransaction, b: WalletAccountTransaction) => {
    if (a.blockTime === undefined && b.blockTime === undefined) return 0;
    if (a.blockTime === undefined) return -1;
    if (b.blockTime === undefined) return 1;

    return a.blockTime - b.blockTime;
};

type EarnTransactionListProps = {
    listHeaderComponent: JSX.Element;
    account: Account;
    filter: EarnTransactionListFilter;
    onRefresh?: () => Promise<unknown>;
};

export const EarnTransactionList = ({
    listHeaderComponent,
    account,
    filter,
    onRefresh,
}: EarnTransactionListProps) => {
    const accountKey = account.key;
    const { dispatch } = useServices(injectDispatch);
    const isBlockchainInitialized = useSelector(selectIsBlockchainInitialized);
    const isConnectAndBlockchainInitializationPending = useSelector(
        selectIsConnectAndBlockchainInitializationPending,
    );
    const { bottom } = useBannerAwareSafeAreaInsets();
    const isBottomInsetApplicable = useIsBottomInsetApplicable();

    const {
        applyStyle,
        utils: { colors },
    } = useNativeStyles();

    const fetchStatus = useSelector(
        (state: TransactionsRootState) =>
            selectAccountTransactionsFetchStatus(state, accountKey)?.status,
    );
    const isLoadingTransactions = fetchStatus === 'loading';
    const directRpcHistoryState = useDirectRpcHistoryState(accountKey);
    const areAllTransactionsLoaded = useSelector(
        (state: TransactionsRootState & AccountsRootState) =>
            selectAreAllAccountTransactionsLoaded(state, accountKey),
    );

    const transactions = useSelector((state: TransactionsRootState & TokensRootState) => {
        switch (filter.type) {
            case 'staking':
                return selectAccountStakeTypeTransactionsWithTokenTransfers(state, accountKey);
            case 'yield':
                return selectAccountYieldVaultTransactionsWithTokenTransfers(
                    state,
                    accountKey,
                    filter.vaultContract,
                );
            default:
                return exhaustive(filter);
        }
    });

    const accountTransactionCount = useSelector(
        (state: TransactionsRootState & AccountsRootState) =>
            selectAccountTransactionsCount(state, accountKey),
    );

    const txnsPerPage = getTxsPerPage(account.networkType);

    const isFirstPageAlreadyFetched = useSelector((state: TransactionsRootState) =>
        selectIsPageAlreadyFetched(state, accountKey, 1, txnsPerPage),
    );

    const [isInitialPageLoaded, setIsInitialPageLoaded] = useState(isFirstPageAlreadyFetched);

    // Count only full cached pages so Load more refetches a partially cached next page.
    // Page 1 is requested separately until its initial fetch succeeds.
    const initialPageNumber = Math.max(1, Math.floor(accountTransactionCount / txnsPerPage));
    const [page, setPage] = useState(initialPageNumber);
    const [hasLoadingOlderFailed, setHasLoadingOlderFailed] = useState(false);
    const isFetchingPageRef = useRef(false);
    const isYieldFilter = filter.type === 'yield';
    // The loader and footer must agree when history ends, even if cached counts differ.
    const isHistoryTotalReported = account.history.total >= 0;
    const hasMoreTransactions =
        !areAllTransactionsLoaded &&
        (!isYieldFilter ||
            !isHistoryTotalReported ||
            page < Math.ceil(account.history.total / txnsPerPage));
    // Direct-RPC history ends at the scanned window, not the first transaction. Reaching past it is
    // left to the button, as auto-fill would keep scanning back for a filter with no matches.
    const olderHistoryFrom =
        isInitialPageLoaded && !hasMoreTransactions ? getOlderHistoryFrom(account) : undefined;
    const isWaitingForBlockchainInitialization =
        !isBlockchainInitialized &&
        isConnectAndBlockchainInitializationPending &&
        (!isInitialPageLoaded || hasMoreTransactions || olderHistoryFrom !== undefined);
    const loadedTransactionCount = useSelector(
        (state: TransactionsRootState) =>
            selectAccountTransactionsWithNulls(state, accountKey).length,
    );

    const { scrollDivider, handleScroll } = useScrollDivider();
    const { isRefreshing, refreshAccountsAndLatestTransactions } = useRefreshAccounts({
        accountKeys: [accountKey],
        perPage: txnsPerPage,
        onRefresh,
    });

    const fetchPage = useCallback(
        async (requestedPage: number, from?: number) => {
            if (!isBlockchainInitialized) return;

            // Initial loading, the button, and auto-fill share this lock before React rerenders.
            if (isFetchingPageRef.current) return;
            isFetchingPageRef.current = true;

            try {
                await dispatch(
                    fetchTransactionsPageThunk({
                        accountKey,
                        page: requestedPage,
                        perPage: txnsPerPage,
                        // A widened window changes what the page holds, so a cached copy is stale.
                        forceRefetch: from !== undefined,
                        from,
                    }),
                ).unwrap();
                // Record the page this request fetched, rather than incrementing potentially newer state.
                setPage(requestedPage);
                // A successful partial page also unlocks pagination; shared idle status does not.
                setIsInitialPageLoaded(true);
                setHasLoadingOlderFailed(false);
            } catch {
                // Only a step back has a place to show its failure; a failed page keeps the list as it is.
                setHasLoadingOlderFailed(from !== undefined);
            } finally {
                isFetchingPageRef.current = false;
            }
        },
        [dispatch, accountKey, txnsPerPage, isBlockchainInitialized],
    );

    const handleOnLoadMore = useCallback(
        () => fetchPage(isInitialPageLoaded ? page + 1 : 1),
        [fetchPage, isInitialPageLoaded, page],
    );

    useEffect(() => {
        if (!isInitialPageLoaded) {
            handleOnLoadMore();
        }
    }, [isInitialPageLoaded, handleOnLoadMore]);

    const handleOnRefresh = () => {
        if (!isBlockchainInitialized) return;

        void refreshAccountsAndLatestTransactions();
    };

    const data = useMemo((): EarnTransactionListItem[] => {
        // groupTransactionsByDate now sorts also pending transactions, if they have blockTime set.
        // This is here to keep the original behavior of having pending transactions in one group
        // at the beginning of the list.
        const [pendingTxs, confirmedTxs] = arrayPartition(transactions, isPending);
        const accountTransactionsByMonth = groupTransactionsByDate(confirmedTxs, 'month');
        if (pendingTxs.length || accountTransactionsByMonth['no-blocktime']) {
            accountTransactionsByMonth['pending'] = [
                ...(accountTransactionsByMonth['no-blocktime'] ?? []),
                ...pendingTxs.sort(sortPendingTransactions),
            ];
            delete accountTransactionsByMonth['no-blocktime'];
        }

        const transactionMonthKeys = Object.keys(accountTransactionsByMonth).sort(
            sortKeysPendingFirst,
        ) as MonthKey[];

        return transactionMonthKeys.flatMap(monthKey => [
            monthKey,
            ...(accountTransactionsByMonth[monthKey] ?? []),
        ]);
    }, [transactions]);

    const hasInitialScanFailed = directRpcHistoryState === 'unscanned' && fetchStatus === 'error';
    const isHistoryUnscanned = directRpcHistoryState === 'unscanned' && !hasInitialScanFailed;
    const historyCoveredSince = useSelector((state: TransactionsRootState & AccountsRootState) =>
        selectHistoryCoveredSince(state, accountKey),
    );
    const [requestedVisibleCount, setRequestedVisibleCount] = useState<number>(txnsPerPage);
    const [autoFillLastPage, setAutoFillLastPage] = useState(
        initialPageNumber + YIELD_AUTO_FILL_PAGE_LIMIT - 1,
    );
    // A vault may have a few transactions in a long history, so each yield round stops early.
    const shouldAutoFillTransactions =
        isYieldFilter &&
        page < autoFillLastPage &&
        transactions.length < requestedVisibleCount &&
        hasMoreTransactions &&
        fetchStatus !== 'error' &&
        isInitialPageLoaded;

    useEffect(() => {
        // One visible page may require several account pages after filtering.
        if (shouldAutoFillTransactions && !isLoadingTransactions) {
            handleOnLoadMore();
        }
    }, [shouldAutoFillTransactions, isLoadingTransactions, handleOnLoadMore]);

    const handleOnLoadMorePress = () => {
        if (isYieldFilter) {
            setRequestedVisibleCount(requestedCount =>
                getNextRequestedTransactionCount({
                    requestedCount,
                    visibleCount: transactions.length,
                    pageSize: txnsPerPage,
                }),
            );
            setAutoFillLastPage(page + YIELD_AUTO_FILL_PAGE_LIMIT);
        }

        if (olderHistoryFrom !== undefined) {
            fetchPage(getOlderHistoryPage(loadedTransactionCount, txnsPerPage), olderHistoryFrom);
        } else {
            handleOnLoadMore();
        }
    };

    useFetchMissingTransactionFiatRates({
        accountKeys: [accountKey],
        isEnabled: transactions.length > 0,
    });

    const renderItem = useCallback(
        ({ item, index }: { item: EarnTransactionListItem; index: number }) => {
            if (typeof item === 'string') {
                return <TransactionListGroupTitle monthKey={item} />;
            }

            return (
                <TransactionListItem
                    transaction={item}
                    accountKey={accountKey}
                    isFirst={typeof data.at(index - 1) === 'string'}
                    isLast={typeof data.at(index + 1) === 'string' || index === data.length - 1}
                />
            );
        },
        [data, accountKey],
    );

    return (
        <TokenMetadataProvider sources={transactionsToTokenMetadataSources(transactions)}>
            <Box flex={1}>
                {scrollDivider}
                <FlashList<EarnTransactionListItem>
                    data={data}
                    renderItem={renderItem}
                    contentContainerStyle={applyStyle(sectionListContainerStyle)}
                    ListEmptyComponent={
                        <TransactionListEmptyState
                            isLoading={isHistoryUnscanned}
                            isDeferred={hasMoreTransactions || isWaitingForBlockchainInitialization}
                            // The list is empty here, so a reachable older window is what sets this apart
                            // from an account without any matching transactions.
                            isRecentWindowEmpty={olderHistoryFrom !== undefined}
                        />
                    }
                    ListHeaderComponent={listHeaderComponent}
                    ListFooterComponent={
                        <TransactionsListFooter
                            hasMoreTransactions={
                                isBlockchainInitialized &&
                                (hasMoreTransactions ||
                                    olderHistoryFrom !== undefined ||
                                    hasInitialScanFailed)
                            }
                            isOlderHistory={olderHistoryFrom !== undefined}
                            // The skeleton stands in for the loader until the first scan is done.
                            isLoading={
                                !isHistoryUnscanned &&
                                (isLoadingTransactions ||
                                    shouldAutoFillTransactions ||
                                    isWaitingForBlockchainInitialization)
                            }
                            onButtonPress={handleOnLoadMorePress}
                        >
                            {(olderHistoryFrom !== undefined || hasInitialScanFailed) && (
                                <OlderHistoryStatus
                                    historyCoveredSince={historyCoveredSince}
                                    hasLoadingFailed={hasLoadingOlderFailed || hasInitialScanFailed}
                                />
                            )}
                        </TransactionsListFooter>
                    }
                    ListFooterComponentStyle={applyStyle(listFooterStyle, {
                        insetBottom: isBottomInsetApplicable ? bottom : 0,
                    })}
                    refreshControl={
                        <RefreshControl
                            refreshing={isRefreshing}
                            onRefresh={handleOnRefresh}
                            colors={[colors.elementFillBrandBold]}
                        />
                    }
                    refreshing={isRefreshing}
                    onScroll={handleScroll}
                />
            </Box>
        </TokenMetadataProvider>
    );
};
