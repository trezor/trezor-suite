import { Platform, View } from 'react-native';
import { FadeOut, LinearTransition } from 'react-native-reanimated';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { type DeviceKey } from '@suite-common/suite-types';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import {
    AnimatedVStack,
    AnimatedView,
    Button,
    Card,
    CenteredTitleHeader,
    Text,
    VStack,
} from '@suite-native/atoms';
import {
    NoDevicePromoBanner,
    selectAreGetTrezorPromoBannersDisabled,
    selectIsGetTrezorBannerClosed,
} from '@suite-native/banners';
import { useConnectDeviceHandler } from '@suite-native/device';
import { Translation, type TxKeyPath } from '@suite-native/intl';
import {
    AccountsImportStackRoutes,
    type HomeStackParamList,
    type HomeStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type StackToStackCompositeNavigationProps,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { ConnectTrezorSvg } from '../../../assets/ConnectTrezorSvg';

const platformSpecificTitle: TxKeyPath = Platform.select({
    ios: 'moduleHome.emptyState.connectTrezor.title.ios',
    default: 'moduleHome.emptyState.connectTrezor.title.android',
});

const cardFlexStyle = prepareNativeStyle<{ flex: 1 | 2 }>((_, { flex }) => ({ flex }));

const cardContentStyle = prepareNativeStyle(utils => ({
    flex: 1,
    justifyContent: 'center',
    paddingTop: utils.spacings.sp24,
    paddingBottom: utils.spacings.sp16,
    paddingHorizontal: utils.spacings.sp16,
}));

const buttonWrapperStyle = prepareNativeStyle(() => ({
    width: '100%',
}));

type NavigationProps = StackToStackCompositeNavigationProps<
    HomeStackParamList,
    HomeStackRoutes.Home,
    RootStackParamList
>;

type EmptyPortfolioCrossroadsProps = {
    deviceKey: DeviceKey | undefined;
};

export const EmptyPortfolioCrossroads = ({ deviceKey }: EmptyPortfolioCrossroadsProps) => {
    const { analytics } = useServices(injectNativeAnalytics);
    const navigation = useNavigation<NavigationProps>();
    const { applyStyle } = useNativeStyles();

    const { onConnectDevicePress } = useConnectDeviceHandler(deviceKey);
    const isGetTrezorBannerClosed = useSelector(selectIsGetTrezorBannerClosed);
    const areGetTrezorPromoBannersDisabled = useSelector(selectAreGetTrezorPromoBannersDisabled);

    const handleConnectDevice = () => {
        onConnectDevicePress();
        analytics.report({
            type: events.emptyDashboardActionEvent.name,
            payload: { action: 'connectDevice' },
        });
    };

    const handleSyncMyCoins = () => {
        navigation.navigate(RootStackRoutes.AccountsImport, {
            screen: AccountsImportStackRoutes.SelectNetwork,
        });
        analytics.report({
            type: events.emptyDashboardActionEvent.name,
            payload: { action: 'syncCoins' },
        });
    };

    return (
        <AnimatedVStack spacing="sp16" flex={1} layout={LinearTransition}>
            <AnimatedView layout={LinearTransition} style={applyStyle(cardFlexStyle, { flex: 2 })}>
                <Card style={applyStyle(cardContentStyle)}>
                    <VStack spacing="sp24" justifyContent="center" alignItems="center">
                        <ConnectTrezorSvg />
                        <CenteredTitleHeader
                            title={<Translation id={platformSpecificTitle} />}
                            subtitle={
                                <Translation id="moduleHome.emptyState.connectTrezor.description" />
                            }
                        />
                        <View style={applyStyle(buttonWrapperStyle)}>
                            <Button onPress={handleConnectDevice}>
                                <Translation id="moduleHome.emptyState.connectTrezor.connectButton" />
                            </Button>
                        </View>
                    </VStack>
                </Card>
            </AnimatedView>
            {!isGetTrezorBannerClosed && !areGetTrezorPromoBannersDisabled && (
                <AnimatedView exiting={FadeOut}>
                    <NoDevicePromoBanner />
                </AnimatedView>
            )}
            <AnimatedView layout={LinearTransition} style={applyStyle(cardFlexStyle, { flex: 1 })}>
                <Card style={applyStyle(cardContentStyle)}>
                    <VStack spacing="sp24" justifyContent="center" alignItems="center">
                        <VStack alignItems="center">
                            <Text variant="headline-sm" textAlign="center">
                                <Translation id="moduleHome.emptyState.syncCoins.title" />
                            </Text>
                            <Text color="contentSecondary" textAlign="center">
                                <Translation id="moduleHome.emptyState.syncCoins.description" />
                            </Text>
                        </VStack>
                        <View style={applyStyle(buttonWrapperStyle)}>
                            <Button
                                onPress={handleSyncMyCoins}
                                intent="neutral"
                                priority="secondary"
                                testID="@home/portfolio/sync-coins-button"
                            >
                                <Translation id="moduleHome.emptyState.syncCoins.syncButton" />
                            </Button>
                        </View>
                    </VStack>
                </Card>
            </AnimatedView>
        </AnimatedVStack>
    );
};
