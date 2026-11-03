import { type ReactElement, useCallback } from 'react';
import { useSelector } from 'react-redux';

import { FlashList, type ListRenderItemInfo } from '@shopify/flash-list';

import { type NetworksRootState } from '@suite-common/networks';
import { type TokenAddress } from '@suite-common/tokens';
import { Box, useBannerAwareSafeAreaInsets, useScrollDivider } from '@suite-native/atoms';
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
    isSendFlow?: boolean;
    tokenContract?: TokenAddress;
    networkFilter?: NetworkSymbol[];
    ListHeaderComponent?: ReactElement;
    ListEmptyComponent?: ReactElement;
    ListFooterComponent?: ReactElement;
};

const contentStyle = prepareNativeStyle(({ spacings }) => ({
    flexGrow: 1,
    marginHorizontal: spacings.sp16,
}));

const footerStyle = prepareNativeStyle<{ bottomInset: number }>((_, { bottomInset }) => ({
    paddingBottom: bottomInset,
}));

export const AccountsList = ({
    onSelectAccount,
    searchValue = '',
    isSendFlow = false,
    tokenContract,
    networkFilter = DEFAULT_NETWORK_FILTER,
    ListHeaderComponent,
    ListEmptyComponent,
    ListFooterComponent,
}: AccountsListProps) => {
    const { scrollDivider, handleScroll } = useScrollDivider();

    const { bottom } = useBannerAwareSafeAreaInsets();
    const { isBottomInsetApplicable, hasFloatingTabs, floatingTabBarHeight } = useBottomInsets();
    const bottomInset = isBottomInsetApplicable ? bottom : floatingTabBarHeight;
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
            {scrollDivider}
            <FlashList
                testID="@accountList"
                automaticallyAdjustKeyboardInsets={hasFloatingTabs}
                automaticallyAdjustsScrollIndicatorInsets={false}
                scrollIndicatorInsets={{ bottom: bottomInset }}
                contentContainerStyle={applyStyle(contentStyle)}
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
                onScroll={handleScroll}
            />
        </>
    );
};
