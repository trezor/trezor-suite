import { useState } from 'react';
import { useSelector } from 'react-redux';

import { FlashList } from '@shopify/flash-list';

import {
    ASSET_TABLE_ROW_LIMIT,
    type AssetTableState,
    selectAreAssetTableSmallBalancesDisplayed,
    selectIsHomeAssetTableFoldable,
    selectIsHomeAssetTableMenuAvailable,
    selectSmallBalanceSummary,
} from '@suite-common/assets';
import { setAreHomeAssetSmallBalancesShown } from '@suite-common/wallet-core';
import { WalletAssetCardSegment, WalletAssetListItem } from '@suite-native/assets';
import {
    Box,
    useBannerAwareSafeAreaInsets,
    useBottomSheetModal,
    useScrollDivider,
} from '@suite-native/atoms';
import { useBottomInsets, useFloatingHeaderHeight } from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';
import { exhaustive } from '@trezor/type-utils';

import { PortfolioAssetListSeparator } from './PortfolioAssetListSeparator';
import { PortfolioAssetNetworkHeader } from './PortfolioAssetNetworkHeader';
import { PortfolioAssetsEmptyState } from './PortfolioAssetsEmptyState';
import { PortfolioAssetsListFooter } from './PortfolioAssetsListFooter';
import { PortfolioAssetsListHeader } from './PortfolioAssetsListHeader';
import { PortfolioAssetsSmallBalancesEmptyState } from './PortfolioAssetsSmallBalancesEmptyState';
import { PortfolioAssetsViewOptionsSheet } from './PortfolioAssetsViewOptionsSheet';
import {
    type PortfolioAssetListEntry,
    selectPortfolioAssetListEntries,
} from './portfolioAssetListSelectors';
import { selectIsAssetListLoading } from '../../homescreenSelectors';

const getEntryKey = (entry: PortfolioAssetListEntry) => {
    switch (entry.type) {
        case 'network':
            return `network-${entry.symbol}`;
        case 'asset':
            return entry.assetKey;
        default:
            return exhaustive(entry);
    }
};

const listContentStyle = prepareNativeStyle<{ topInset: number; bottomInset: number }>(
    ({ spacings }, { topInset, bottomInset }) => ({
        paddingHorizontal: spacings.sp16,
        paddingTop: topInset,
        paddingBottom: bottomInset,
    }),
);

const getEntryType = (entry: PortfolioAssetListEntry) => entry.type;

type RenderEntryParams = {
    item: PortfolioAssetListEntry;
    index: number;
};

export const PortfolioAssetsContent = () => {
    const [isListExpanded, setIsListExpanded] = useState(false);
    // Capping a list no longer than the limit leaves it whole, so no foldability check is needed.
    const rowLimit = isListExpanded ? undefined : ASSET_TABLE_ROW_LIMIT;
    const entries = useSelector((state: AssetTableState) =>
        selectPortfolioAssetListEntries(state, rowLimit),
    );
    const isFoldable = useSelector((state: AssetTableState) =>
        selectIsHomeAssetTableFoldable(state, ASSET_TABLE_ROW_LIMIT),
    );
    const isAssetListLoading = useSelector(selectIsAssetListLoading);
    const hasSmallBalances = useSelector(
        (state: AssetTableState) => selectSmallBalanceSummary(state) !== undefined,
    );
    const areSmallBalancesDisplayed = useSelector(selectAreAssetTableSmallBalancesDisplayed);
    const isMenuAvailable = useSelector(selectIsHomeAssetTableMenuAvailable);
    const { bottomSheetRef, openModal, closeModal } = useBottomSheetModal();
    const { dispatch } = useServices(injectDispatch);
    const { scrollDivider, handleScroll } = useScrollDivider();
    const { bottom } = useBannerAwareSafeAreaInsets();
    const { isBottomInsetApplicable, floatingTabBarHeight } = useBottomInsets();
    const topInset = useFloatingHeaderHeight();
    const bottomInset = isBottomInsetApplicable ? bottom : floatingTabBarHeight;
    const { applyStyle } = useNativeStyles();

    const renderEntryContent = (entry: PortfolioAssetListEntry) => {
        switch (entry.type) {
            case 'network':
                return <PortfolioAssetNetworkHeader symbol={entry.symbol} />;
            case 'asset':
                return <WalletAssetListItem assetKey={entry.assetKey} />;
            default:
                return exhaustive(entry);
        }
    };

    const isLoadingSkeletonVisible = isAssetListLoading && (!isFoldable || isListExpanded);
    const isListEmpty = entries.length === 0;
    const isEmptyStateVisible = isListEmpty && !isAssetListLoading;

    const renderEntry = ({ item, index }: RenderEntryParams) => (
        <WalletAssetCardSegment
            isFirst={index === 0}
            // The skeleton or Show more closes the card when present.
            isLast={index === entries.length - 1 && !isFoldable && !isLoadingSkeletonVisible}
        >
            {renderEntryContent(item)}
        </WalletAssetCardSegment>
    );

    const toggleIsListExpanded = () => {
        setIsListExpanded(previous => !previous);
    };

    const changeSmallBalances = (areShown: boolean) => {
        if (areShown) {
            setIsListExpanded(true);
        }
        dispatch(setAreHomeAssetSmallBalancesShown(areShown));
    };

    const showSmallBalances = () => changeSmallBalances(true);

    const emptyState =
        hasSmallBalances && !areSmallBalancesDisplayed ? (
            <PortfolioAssetsSmallBalancesEmptyState onShowSmallBalancesPress={showSmallBalances} />
        ) : (
            <PortfolioAssetsEmptyState />
        );

    return (
        <Box flex={1}>
            {!topInset && scrollDivider}
            <FlashList
                automaticallyAdjustsScrollIndicatorInsets={false}
                scrollIndicatorInsets={{ top: topInset, bottom: bottomInset }}
                testID="@home/portfolio-assets"
                contentContainerStyle={applyStyle(listContentStyle, {
                    topInset,
                    bottomInset,
                })}
                data={entries}
                renderItem={renderEntry}
                keyExtractor={getEntryKey}
                getItemType={getEntryType}
                // FlashList re-renders rows only when `data` or `extraData` changes. The skeleton can
                // disappear while `data` stays the same, and the last row must then round its corners.
                extraData={isLoadingSkeletonVisible}
                ItemSeparatorComponent={PortfolioAssetListSeparator}
                // Switching the grouping inserts network headers above the rows; anchoring on a row
                // would scroll away from them.
                maintainVisibleContentPosition={{ disabled: true }}
                onScroll={handleScroll}
                ListHeaderComponent={
                    <PortfolioAssetsListHeader
                        isNewBannerVisible={!isListEmpty}
                        onViewOptionsPress={openModal}
                    />
                }
                ListEmptyComponent={isEmptyStateVisible ? emptyState : null}
                ListFooterComponent={
                    <PortfolioAssetsListFooter
                        isListExpanded={isListExpanded}
                        isListEmpty={isListEmpty}
                        isFoldable={isFoldable}
                        isLoadingSkeletonVisible={isLoadingSkeletonVisible}
                        onShowMorePress={toggleIsListExpanded}
                    />
                }
            />
            {isMenuAvailable && (
                <PortfolioAssetsViewOptionsSheet
                    bottomSheetRef={bottomSheetRef}
                    onSmallBalancesChange={changeSmallBalances}
                    onHiddenTokensPress={closeModal}
                />
            )}
        </Box>
    );
};
