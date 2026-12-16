import { type ReactElement, type ReactNode } from 'react';
import { View } from 'react-native';
import type { EdgeInsets } from 'react-native-safe-area-context';

import { FlashList, type ListRenderItemInfo } from '@shopify/flash-list';

import { type AccountKey } from '@suite-common/wallet-types';
import { Box, useBannerAwareSafeAreaInsets, useScrollDivider } from '@suite-native/atoms';
import { useIsBottomInsetApplicable } from '@suite-native/navigation';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

export type GroupedAccountsListRow = {
    accountKey: AccountKey;
    isFirst: boolean;
    isLast: boolean;
    hasBottomSpacing?: boolean;
};

type GroupedAccountsListProps = {
    rows: readonly GroupedAccountsListRow[];
    renderRow: (row: GroupedAccountsListRow) => ReactNode;
    ListHeaderComponent?: ReactElement;
    ListEmptyComponent?: ReactElement;
    ListFooterComponent?: ReactElement;
};

const contentStyle = prepareNativeStyle(({ spacings }) => ({
    flexGrow: 1,
    marginHorizontal: spacings.sp16,
}));

const footerStyle = prepareNativeStyle<{
    insets: EdgeInsets;
    isBottomInsetApplicable: boolean;
}>((_, { insets, isBottomInsetApplicable }) => ({
    paddingBottom: isBottomInsetApplicable ? insets.bottom : 0,
}));

const rowStyle = prepareNativeStyle<{
    isFirst: boolean;
    isLast: boolean;
    hasBottomSpacing: boolean;
}>((utils, { isFirst, isLast, hasBottomSpacing }) => ({
    backgroundColor: utils.colors.surfaceFillRaised,
    extend: [
        {
            condition: isFirst,
            style: {
                borderTopLeftRadius: utils.borders.radii.r16,
                borderTopRightRadius: utils.borders.radii.r16,
            },
        },
        {
            condition: isLast,
            style: {
                borderBottomLeftRadius: utils.borders.radii.r16,
                borderBottomRightRadius: utils.borders.radii.r16,
            },
        },
        {
            condition: hasBottomSpacing,
            style: {
                marginBottom: utils.spacings.sp16,
            },
        },
    ],
}));

export const GroupedAccountsList = ({
    rows,
    renderRow,
    ListHeaderComponent,
    ListEmptyComponent,
    ListFooterComponent,
}: GroupedAccountsListProps) => {
    const { scrollDivider, handleScroll } = useScrollDivider();

    const insets = useBannerAwareSafeAreaInsets();
    const isBottomInsetApplicable = useIsBottomInsetApplicable();
    const { applyStyle } = useNativeStyles();

    const renderItem = ({ item }: ListRenderItemInfo<GroupedAccountsListRow>) => (
        <View
            style={applyStyle(rowStyle, {
                isFirst: item.isFirst,
                isLast: item.isLast,
                hasBottomSpacing: item.hasBottomSpacing ?? item.isLast,
            })}
        >
            {renderRow(item)}
        </View>
    );

    return (
        <>
            {scrollDivider}
            <FlashList
                testID="@accountList"
                contentContainerStyle={applyStyle(contentStyle)}
                data={rows}
                keyExtractor={item => item.accountKey}
                renderItem={renderItem}
                ListHeaderComponent={ListHeaderComponent}
                ListEmptyComponent={ListEmptyComponent}
                ListFooterComponent={
                    <Box style={applyStyle(footerStyle, { insets, isBottomInsetApplicable })}>
                        {ListFooterComponent}
                    </Box>
                }
                keyboardShouldPersistTaps="handled"
                maintainVisibleContentPosition={{ disabled: true }}
                onScroll={handleScroll}
            />
        </>
    );
};
