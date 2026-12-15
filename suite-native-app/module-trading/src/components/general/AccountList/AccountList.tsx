import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';
import { FlashList } from '@shopify/flash-list';

import {
    type DeviceRootState,
    selectDeviceKeyByStaticSessionId,
    selectIsDeviceInViewOnlyMode,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { type TradingType } from '@suite-common/trading';
import { Divider } from '@suite-native/atoms';
import { TradingStackRoutes } from '@suite-native/navigation';
import { type SectionListData, useSectionList } from '@suite-native/trading-atoms';
import { type ReceiveAccount, type TradingStackNavigationProp } from '@suite-native/trading-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { AccountListFooter } from './AccountListFooter';
import { AccountListItem } from './AccountListItem';
import { NoAccountsComponent } from './NoAccountsComponent';
import { useCloseTradingFlow } from '../../../hooks/general/useCloseTradingFlow';
import { useTradingReceiveAccountSelection } from '../../../hooks/general/useTradingReceiveAccountSelection';

type NavigationProp = TradingStackNavigationProp<TradingStackRoutes.ReceiveAccounts>;

export type AccountsListProps = {
    data: SectionListData<ReceiveAccount>;
    symbol: NetworkSymbol;
    onAddAccountTap: () => void;
    tradingType: Exclude<TradingType, 'sell'>;
};

const contentContainerStyle = prepareNativeStyle<{
    insetBottom: number;
}>((utils, { insetBottom }) => ({
    paddingBottom: Math.max(insetBottom, utils.spacings.sp16),
    paddingHorizontal: utils.spacings.sp16,
}));

const listStyle = prepareNativeStyle(({ spacings }) => ({
    flex: 1,
    marginHorizontal: -spacings.sp16,
}));

export const keyExtractor = (item: ReceiveAccount) =>
    `${item.account.key}_${item.address?.address ?? 'address_undefined'}`;

export const AccountList = ({ data, symbol, onAddAccountTap, tradingType }: AccountsListProps) => {
    const navigation = useNavigation<NavigationProp>();
    const { applyStyle } = useNativeStyles();
    const { bottom: insetBottom } = useSafeAreaInsets();
    // The accounts in `data` belong to one wallet, whose device decides whether an account can be
    // added. An empty list is the list of the selected device.
    const deviceKey = useSelector(
        (state: DeviceRootState) =>
            selectDeviceKeyByStaticSessionId(state, data[0]?.data[0]?.account.deviceState) ??
            selectSelectedDeviceKey(state),
    );
    const isDeviceInViewOnlyMode = useSelector((state: DeviceRootState) =>
        selectIsDeviceInViewOnlyMode(state, deviceKey),
    );
    const selectReceiveAccount = useTradingReceiveAccountSelection(tradingType);
    const closeTradingFlow = useCloseTradingFlow();

    const onItemSelect = (receiveAccount: ReceiveAccount) => {
        if (receiveAccount.account.addresses) {
            navigation.navigate(TradingStackRoutes.TradingReceiveAddress, {
                accountKey: receiveAccount.account.key,
                tradingType,
            });

            return;
        }

        selectReceiveAccount(receiveAccount);
        closeTradingFlow();
    };

    const renderItem = (item: ReceiveAccount) => (
        <AccountListItem
            receiveAccount={item}
            deviceKey={deviceKey}
            onPress={() => onItemSelect(item)}
        />
    );

    const {
        data: internalData,
        keyExtractor: internalKeyExtractor,
        renderItem: internalRenderItem,
        itemsCount,
    } = useSectionList({
        data,
        keyExtractor,
        renderItem,
        noSingletonSectionHeader: true,
        isLastItemRounded: true,
    });

    const shouldHaveFooter = !isDeviceInViewOnlyMode;

    const footer = shouldHaveFooter ? (
        <AccountListFooter onAddAccountTap={onAddAccountTap} />
    ) : undefined;

    if (itemsCount === 0) {
        return (
            <NoAccountsComponent
                symbol={symbol}
                deviceKey={deviceKey}
                onActivateAccount={onAddAccountTap}
            />
        );
    }

    return (
        <FlashList
            automaticallyAdjustsScrollIndicatorInsets={false}
            scrollIndicatorInsets={{ bottom: insetBottom }}
            style={applyStyle(listStyle)}
            contentContainerStyle={applyStyle(contentContainerStyle, {
                insetBottom,
            })}
            renderItem={internalRenderItem}
            ItemSeparatorComponent={Divider}
            ListFooterComponent={footer}
            data={internalData}
            keyExtractor={internalKeyExtractor}
        />
    );
};
