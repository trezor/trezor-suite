import { type JSX, useState } from 'react';
import { RefreshControl } from 'react-native';

import { FlashList } from '@shopify/flash-list';

import { TokenMetadataProvider } from '@suite-common/token';
import { type TokenAddress } from '@suite-common/tokens';
import {
    Box,
    ScreenBottomEdgeFade,
    useBannerAwareSafeAreaInsets,
    useScrollDivider,
} from '@suite-native/atoms';
import {
    OlderHistoryStatus,
    TokenTransferListItem,
    TransactionListEmptyState,
    TransactionListGroupTitle,
    TransactionListItem,
    TransactionsListFooter,
} from '@suite-native/transactions';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { AssetTransactionSubtitle } from './AssetTransactionSubtitle';
import { useAssetTransactions } from '../hooks/useAssetTransactions';
import { type AssetTransactionListItem } from '../utils/assetTransactionsUtils';

const listContainerStyle = prepareNativeStyle<{ floatingFooterHeight: number }>(
    (utils, { floatingFooterHeight }) => ({
        paddingTop: utils.spacings.sp8,
        paddingBottom: floatingFooterHeight,
    }),
);

const floatingFooterStyle = prepareNativeStyle<{ bottomInset: number }>((_, { bottomInset }) => ({
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingBottom: bottomInset,
}));

const listFooterStyle = prepareNativeStyle(utils => ({
    paddingBottom: utils.spacings.sp32,
}));

type RenderItemParams = {
    item: AssetTransactionListItem;
};

const getItemType = (item: AssetTransactionListItem) => {
    if (typeof item === 'string') {
        return 'dayTitle';
    }

    return item.tokenTransfer ? 'tokenTransfer' : 'transaction';
};

const renderItem = ({ item }: RenderItemParams) => {
    if (typeof item === 'string') {
        return <TransactionListGroupTitle dayKey={item} />;
    }

    return item.tokenTransfer ? (
        <TokenTransferListItem
            transaction={item.transaction}
            tokenTransfer={item.tokenTransfer}
            accountKey={item.accountKey}
            isFirst={item.isFirstOfDay}
            isLast={item.isLastOfDay}
            subtitleComponent={AssetTransactionSubtitle}
        />
    ) : (
        <TransactionListItem
            transaction={item.transaction}
            accountKey={item.accountKey}
            isFirst={item.isFirstOfDay}
            isLast={item.isLastOfDay}
            subtitleComponent={AssetTransactionSubtitle}
        />
    );
};

type AssetTransactionListProps = {
    networkSymbol: NetworkSymbol;
    tokenContract?: TokenAddress;
    listHeaderComponent: JSX.Element;
    floatingFooter?: JSX.Element;
};

export const AssetTransactionList = ({
    networkSymbol,
    tokenContract,
    listHeaderComponent,
    floatingFooter,
}: AssetTransactionListProps) => {
    const [footerHeight, setFooterHeight] = useState(0);
    const floatingFooterHeight = floatingFooter ? footerHeight : 0;
    const { bottom: bottomInset } = useBannerAwareSafeAreaInsets();
    const {
        applyStyle,
        utils: { colors },
    } = useNativeStyles();
    const { scrollDivider, handleScroll } = useScrollDivider();
    const {
        items,
        tokenMetadataSources,
        hasMoreTransactions,
        needsOlderHistoryScan,
        historyCoveredSince,
        hasLoadingFailed,
        isEmptyStateDeferred,
        isInitialLoading,
        isLoadingMore,
        isRefreshing,
        loadMore,
        refresh,
    } = useAssetTransactions({ networkSymbol, tokenContract });

    return (
        <TokenMetadataProvider sources={tokenMetadataSources}>
            <Box flex={1}>
                {scrollDivider}
                <FlashList<AssetTransactionListItem>
                    testID="@assets/asset-detail/transactions"
                    data={items}
                    renderItem={renderItem}
                    getItemType={getItemType}
                    contentContainerStyle={applyStyle(listContainerStyle, { floatingFooterHeight })}
                    automaticallyAdjustsScrollIndicatorInsets={!floatingFooter}
                    scrollIndicatorInsets={{ bottom: floatingFooterHeight }}
                    ListEmptyComponent={
                        <TransactionListEmptyState
                            isLoading={isInitialLoading}
                            isDeferred={isEmptyStateDeferred}
                            isRecentWindowEmpty={needsOlderHistoryScan}
                        />
                    }
                    ListHeaderComponent={listHeaderComponent}
                    ListFooterComponent={
                        isInitialLoading ? null : (
                            <TransactionsListFooter
                                hasMoreTransactions={hasMoreTransactions}
                                isOlderHistory={needsOlderHistoryScan}
                                isLoading={isLoadingMore}
                                onButtonPress={loadMore}
                            >
                                {(needsOlderHistoryScan || hasLoadingFailed) && (
                                    <OlderHistoryStatus
                                        historyCoveredSince={historyCoveredSince}
                                        hasLoadingFailed={hasLoadingFailed}
                                    />
                                )}
                            </TransactionsListFooter>
                        )
                    }
                    ListFooterComponentStyle={applyStyle(listFooterStyle)}
                    refreshControl={
                        <RefreshControl
                            refreshing={isRefreshing}
                            onRefresh={refresh}
                            colors={[colors.elementFillBrandBold]}
                        />
                    }
                    refreshing={isRefreshing}
                    onScroll={handleScroll}
                />
                {floatingFooter && (
                    <Box
                        pointerEvents="box-none"
                        style={applyStyle(floatingFooterStyle, { bottomInset })}
                        onLayout={event => setFooterHeight(event.nativeEvent.layout.height)}
                    >
                        {footerHeight > bottomInset && <ScreenBottomEdgeFade />}
                        {floatingFooter}
                    </Box>
                )}
            </Box>
        </TokenMetadataProvider>
    );
};
