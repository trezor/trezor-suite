import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { selectAccountFiatBalance } from '@suite-common/assets';
import { type TokenAddress } from '@suite-common/tokens';
import { type Account } from '@suite-common/wallet-types';
import { parseAccountKey } from '@suite-common/wallet-utils';
import { AccountLabel, type NativeAccountsRootState } from '@suite-native/accounts';
import { Box, HStack, ToolbarIconButton } from '@suite-native/atoms';
import { useYieldFlowData } from '@suite-native/earn';
import { BaseCurrencyAmountFormatter } from '@suite-native/formatters';
import { TokenIcon } from '@suite-native/icons';
import { useTranslate } from '@suite-native/intl';
import {
    type RootStackParamList,
    RootStackRoutes,
    ScreenHeader,
    type StackNavigationProps,
    YieldStackRoutes,
} from '@suite-native/navigation';
import { selectIsRegionRestricted } from '@suite-native/regions';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

const headerStyle = prepareNativeStyle(utils => ({
    flexShrink: 1,
    alignItems: 'center',
    gap: utils.spacings.sp8,
}));

const textColumnStyle = prepareNativeStyle(() => ({
    flexShrink: 1,
}));

interface YieldVaultDetailScreenHeaderProps {
    account: Account;
    tokenContract: TokenAddress;
}

export const YieldVaultDetailScreenHeader = ({
    account,
    tokenContract,
}: YieldVaultDetailScreenHeaderProps) => {
    const isRegionRestricted = useSelector(selectIsRegionRestricted);
    const { applyStyle } = useNativeStyles();
    const { translate } = useTranslate();
    const navigation =
        useNavigation<StackNavigationProps<RootStackParamList, RootStackRoutes.YieldVaultDetail>>();

    const { networkSymbol, deviceStaticSessionId } = parseAccountKey(account.key);

    const fiatBalance = useSelector((state: NativeAccountsRootState) =>
        selectAccountFiatBalance(state, account.key),
    );

    const { vault } = useYieldFlowData({
        accountKey: account.key,
        tokenContract,
        displayError: false,
    });

    return (
        <>
            <ScreenHeader
                customContent={
                    <HStack spacing="sp12" style={applyStyle(headerStyle)}>
                        <TokenIcon
                            tokenSymbol={networkSymbol}
                            networkSymbol={networkSymbol}
                            size="small"
                        />
                        <Box style={applyStyle(textColumnStyle)}>
                            <AccountLabel
                                accountDescriptor={account.descriptor}
                                networkSymbol={networkSymbol}
                                deviceStaticSessionId={deviceStaticSessionId}
                                variant="body-md-strong"
                                numberOfLines={1}
                                ellipsizeMode="tail"
                                showAccountTypeBadge
                            />

                            <BaseCurrencyAmountFormatter
                                value={fiatBalance}
                                variant="body-sm"
                                color="contentSecondary"
                            />
                        </Box>
                    </HStack>
                }
                rightIcon={
                    !isRegionRestricted &&
                    vault && (
                        <ToolbarIconButton
                            iconName="info"
                            accessibilityLabel={translate('generic.buttons.learnMore')}
                            onPress={() =>
                                navigation.navigate(RootStackRoutes.YieldNavigator, {
                                    screen: YieldStackRoutes.HowYieldWorks,
                                    params: {
                                        accountKey: account.key,
                                        tokenContract,
                                        isInfoOnly: true,
                                    },
                                })
                            }
                        />
                    )
                }
                closeActionType="back"
            />
        </>
    );
};
