import { type ReactElement, useCallback } from 'react';
import type { EdgeInsets } from 'react-native-safe-area-context';

import { FlashList, type ListRenderItemInfo } from '@shopify/flash-list';

import { Box, useBannerAwareSafeAreaInsets, useScrollDivider } from '@suite-native/atoms';
import { useIsBottomInsetApplicable } from '@suite-native/navigation';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { AccountsListRow, type RenderAccountItem } from './AccountsListRow';
import { type FilteredDeviceAccountListRow } from '../../selectors';

type AccountsListBaseProps = {
    rows: FilteredDeviceAccountListRow[];
    renderAccountItem: RenderAccountItem;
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

/**
 * The grouped account list layout shared by the account-first `AccountsList` and the
 * asset-first `AssetAccountsList`; what each row shows is up to them.
 */
export const AccountsListBase = ({
    rows,
    renderAccountItem,
    ListHeaderComponent,
    ListEmptyComponent,
    ListFooterComponent,
}: AccountsListBaseProps) => {
    const { scrollDivider, handleScroll } = useScrollDivider();

    const insets = useBannerAwareSafeAreaInsets();
    const isBottomInsetApplicable = useIsBottomInsetApplicable();
    const { applyStyle } = useNativeStyles();

    const renderItem = useCallback(
        ({ item }: ListRenderItemInfo<FilteredDeviceAccountListRow>) => (
            <AccountsListRow
                {...item}
                hasBottomSpacing={item.isLast}
                renderAccountItem={renderAccountItem}
            />
        ),
        [renderAccountItem],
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
