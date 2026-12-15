import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { type TradingType } from '@suite-common/trading';
import { selectAccountLabel } from '@suite-native/accounts';
import { Text, VStack } from '@suite-native/atoms';
import { Translation, useTranslate } from '@suite-native/intl';
import { type CombinedLabelingState } from '@suite-native/labeling';
import {
    type AppTabsParamList,
    type AppTabsRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type TabToStackCompositeNavigationProp,
    TradingStackRoutes,
} from '@suite-native/navigation';
import { OverviewRow } from '@suite-native/trading-atoms';
import { type ReceiveAccount } from '@suite-native/trading-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { type Color } from '@trezor/theme';

export type ReceiveAccountPickerProps = {
    symbol: NetworkSymbol | undefined;
    receiveAccount: ReceiveAccount | undefined;
    tradingType: Exclude<TradingType, 'sell'>;
    testID?: string;
    noBottomBorder?: boolean;
};

type RightTextProps = {
    children: ReactNode;
    color: Color;
    variant?: 'body-md' | 'body-sm';
    testID?: string;
};

type ReceiveAccountPickerRightProps = {
    accountLabel: string | undefined;
    testID?: string;
};

export type NavigationProps = TabToStackCompositeNavigationProp<
    AppTabsParamList,
    AppTabsRoutes.Trading,
    RootStackParamList
>;

const RightText = ({ color, variant = 'body-sm', testID, children }: RightTextProps) => (
    <Text
        color={color}
        variant={variant}
        testID={testID}
        textAlign="right"
        ellipsizeMode="tail"
        numberOfLines={1}
    >
        {children}
    </Text>
);

const ReceiveAccountPickerRight = ({ accountLabel, testID }: ReceiveAccountPickerRightProps) => {
    if (accountLabel == null) {
        return (
            <RightText
                color="contentSecondary"
                testID={testID ? `${testID}/not-selected` : undefined}
            >
                <Translation id="moduleTrading.notSelected" />
            </RightText>
        );
    }

    return (
        <RightText
            color="contentPrimary"
            testID={testID ? `${testID}/selected-account` : undefined}
        >
            {accountLabel}
        </RightText>
    );
};

export const ReceiveAccountPicker = ({
    receiveAccount,
    symbol,
    tradingType,
    noBottomBorder = false,
    testID,
}: ReceiveAccountPickerProps) => {
    const { translate } = useTranslate();
    const navigation = useNavigation<NavigationProps>();

    const account = receiveAccount?.account;

    const accountLabel = useSelector((state: CombinedLabelingState) =>
        account !== undefined
            ? (selectAccountLabel(
                  state,
                  account.deviceState,
                  account.descriptor,
                  account.symbol,
                  selectSelectedDeviceKey(state),
              ) ?? '') // important to be `''` there is logic that relays on it
            : undefined,
    );

    if (!symbol) {
        return null;
    }

    const openAccountPicker = () =>
        navigation.navigate(RootStackRoutes.TradingStack, {
            screen: TradingStackRoutes.ReceiveAccounts,
            params: { symbol, tradingType },
        });

    return (
        <OverviewRow
            title={translate('moduleTrading.tradingScreen.receiveAccount')}
            onPress={openAccountPicker}
            testID={testID}
            noBottomBorder={noBottomBorder}
        >
            <VStack spacing={0} paddingLeft="sp20">
                <ReceiveAccountPickerRight accountLabel={accountLabel} testID={testID} />
            </VStack>
        </OverviewRow>
    );
};
