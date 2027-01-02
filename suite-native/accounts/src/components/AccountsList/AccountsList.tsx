import { type ReactElement, useCallback } from 'react';
import { useSelector } from 'react-redux';

import { FlashList, type ListRenderItemInfo } from '@shopify/flash-list';

import { type NetworksRootState } from '@suite-common/networks';
import { type TokenAddress } from '@suite-common/tokens';
import { Box, useScrollDivider } from '@suite-native/atoms';
import { useBottomInsets } from '@suite-native/navigation';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { AccountsListRow } from './AccountsListRow';
import {
    type FilteredDeviceAccountListRow,
    type NativeAccountsRootState,
    selectFilteredDeviceAccountListRows,
} from '../../selectors';
import { type OnSelectAccount } from '../../types';

const DEFAULT_NETWORK_FILTER: NetworkSymbol[] = [];

type AccountsListProps = {
    onSelectAccount: OnSelectAccount;
    searchValue?: string;
    topInset?: number;
    isSendFlow?: boolean;
    tokenContract?: TokenAddress;
    networkFilter?: NetworkSymbol[];
    ListHeaderComponent?: ReactElement;
    ListEmptyComponent?: ReactElement;
    ListFooterComponent?: ReactElement;
};

const contentStyle = prepareNativeStyle<{ topInset: number }>(({ spacings }, { topInset }) => ({
    paddingTop: topInset,
    flexGrow: 1,
    marginHorizontal: spacings.sp16,
}));

const footerStyle = prepareNativeStyle<{ bottomInset: number }>((_, { bottomInset }) => ({
    paddingBottom: bottomInset,
}));

export const AccountsList = ({
    onSelectAccount,
    searchValue = '',
    topInset = 0,
    isSendFlow = false,
    tokenContract,
    networkFilter = DEFAULT_NETWORK_FILTER,
    ListHeaderComponent,
    ListEmptyComponent,
    ListFooterComponent,
}: AccountsListProps) => {
    const { scrollDivider, handleScroll } = useScrollDivider();

    const { bottomInset, hasFloatingTabBar } = useBottomInsets();
    // A floating header fades the list out instead.
    const hasScrollDivider = !topInset;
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
                tokenContract={tokenContract}
                onSelectAccount={onSelectAccount}
            />
        ),
        [onSelectAccount, tokenContract],
    );

    return (
        <>
            {hasScrollDivider && scrollDivider}
            <FlashList
                testID="@accountList"
                // The list reaches the bottom of the screen under the floating tab bar, where
                // the keyboard would cover its last rows.
                automaticallyAdjustKeyboardInsets={hasFloatingTabBar}
                automaticallyAdjustsScrollIndicatorInsets={false}
                scrollIndicatorInsets={{ top: topInset, bottom: bottomInset }}
                contentContainerStyle={applyStyle(contentStyle, { topInset })}
                data={accountListRows}
                keyExtractor={item => item.accountKey}
                renderItem={renderItem}
                ListHeaderComponent={ListHeaderComponent}
                ListEmptyComponent={ListEmptyComponent}
                ListFooterComponent={
                    <Box style={applyStyle(footerStyle, { bottomInset })}>
                        {ListFooterComponent}
                    </Box>
                }
                keyboardShouldPersistTaps="handled"
                maintainVisibleContentPosition={{ disabled: true }}
                onScroll={hasScrollDivider ? handleScroll : undefined}
            />
        </>
    );
};
