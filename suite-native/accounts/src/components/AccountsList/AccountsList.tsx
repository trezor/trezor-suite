import { type ReactElement, useCallback } from 'react';
import type { EdgeInsets } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';

import { FlashList, type ListRenderItemInfo } from '@shopify/flash-list';
import { type RequireAtLeastOne } from 'type-fest';

import { type NetworksRootState } from '@suite-common/networks';
import { type TokenAddress } from '@suite-common/tokens';
import { Box, useBannerAwareSafeAreaInsets, useScrollDivider } from '@suite-native/atoms';
import { useIsBottomInsetApplicable } from '@suite-native/navigation';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { AccountsListRow, type RenderAccountItem } from './AccountsListRow';
import {
    type FilteredDeviceAccountListRow,
    type NativeAccountsRootState,
    selectFilteredDeviceAccountListRows,
} from '../../selectors';
import { type OnSelectAccount } from '../../types';

export type { RenderAccountItem } from './AccountsListRow';

const DEFAULT_NETWORK_FILTER: NetworkSymbol[] = [];

type AccountsListProps = RequireAtLeastOne<
    {
        onSelectAccount?: OnSelectAccount;
        renderAccountItem?: RenderAccountItem;
        searchValue?: string;
        isSendFlow?: boolean;
        tokenContract?: TokenAddress;
        networkFilter?: NetworkSymbol[];
        ListHeaderComponent?: ReactElement;
        ListEmptyComponent?: ReactElement;
        ListFooterComponent?: ReactElement;
    },
    'onSelectAccount' | 'renderAccountItem'
>;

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

export const AccountsList = ({
    onSelectAccount,
    renderAccountItem,
    searchValue = '',
    isSendFlow = false,
    tokenContract,
    networkFilter = DEFAULT_NETWORK_FILTER,
    ListHeaderComponent,
    ListEmptyComponent,
    ListFooterComponent,
}: AccountsListProps) => {
    const { scrollDivider, handleScroll } = useScrollDivider();

    const insets = useBannerAwareSafeAreaInsets();
    const isBottomInsetApplicable = useIsBottomInsetApplicable();
    const { applyStyle } = useNativeStyles();

    const accountListRows = useSelector((state: NativeAccountsRootState & NetworksRootState) =>
        selectFilteredDeviceAccountListRows(
            state,
            searchValue,
            isSendFlow,
            networkFilter,
            tokenContract,
        ),
    );

    const renderItem = useCallback(
        ({ item }: ListRenderItemInfo<FilteredDeviceAccountListRow>) => (
            <AccountsListRow
                {...item}
                hasBottomSpacing={item.isLast}
                onSelectAccount={onSelectAccount}
                renderAccountItem={renderAccountItem}
            />
        ),
        [onSelectAccount, renderAccountItem],
    );

    return (
        <>
            {scrollDivider}
            <FlashList
                testID="@accountList"
                contentContainerStyle={applyStyle(contentStyle)}
                data={accountListRows}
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
