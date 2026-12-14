import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import {
    type DeviceRootState,
    selectDeviceModel,
    selectIsDeviceInitialized,
} from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { Box, Button, Card, CenteredTitleHeader, VStack } from '@suite-native/atoms';
import { ConfirmOnTrezorAnimation } from '@suite-native/confirm-on-trezor';
import { Translation } from '@suite-native/intl';
import {
    DeviceOnboardingStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';
import { DeviceModelInternal } from '@trezor/device-utils';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

const cardStyle = prepareNativeStyle(utils => ({
    justifyContent: 'center',
    paddingTop: utils.spacings.sp32,
    paddingBottom: utils.spacings.sp16,
    paddingHorizontal: utils.spacings.sp16,
}));

const contentStyle = prepareNativeStyle(_ => ({
    width: '100%',
}));

const buttonStyle = prepareNativeStyle(_ => ({
    width: '100%',
}));

type UninitializedConnectedDeviceStateProps = {
    deviceKey: DeviceKey | undefined;
};

export const UninitializedConnectedDeviceState = ({
    deviceKey,
}: UninitializedConnectedDeviceStateProps) => {
    const { applyStyle } = useNativeStyles();
    const navigation =
        useNavigation<StackNavigationProps<RootStackParamList, RootStackRoutes.AppTabs>>();

    const deviceModel = useSelector((state: DeviceRootState) =>
        selectDeviceModel(state, deviceKey),
    );
    const isDeviceInitialized = useSelector((state: DeviceRootState) =>
        selectIsDeviceInitialized(state, deviceKey),
    );

    const navigateToDeviceOnboarding = () => {
        navigation.navigate(RootStackRoutes.DeviceOnboardingStack, {
            screen: DeviceOnboardingStackRoutes.DeviceVisualCheck,
            params: {
                deviceModel: deviceModel ?? DeviceModelInternal.UNKNOWN,
            },
        });
    };

    return (
        <Card style={applyStyle(cardStyle)}>
            <VStack spacing="sp24" style={applyStyle(contentStyle)}>
                {/* Prevents translation clipping on CenteredTitleHeader in some languages. */}
                <Box alignItems="center">
                    <ConfirmOnTrezorAnimation />
                </Box>
                {isDeviceInitialized ? (
                    <CenteredTitleHeader
                        title={
                            <Translation id="moduleHome.emptyState.deviceChecksRequired.title" />
                        }
                        subtitle={
                            <Translation id="moduleHome.emptyState.deviceChecksRequired.subtitle" />
                        }
                        testID="@homescreen/deviceChecksRequiredText"
                    />
                ) : (
                    <CenteredTitleHeader
                        title={<Translation id="moduleHome.emptyState.uninitializedDevice.title" />}
                        subtitle={
                            <Translation id="moduleHome.emptyState.uninitializedDevice.subtitle" />
                        }
                        testID="@homescreen/uninitializedConnectedDeviceText"
                    />
                )}
                <Button onPress={navigateToDeviceOnboarding} style={applyStyle(buttonStyle)}>
                    {isDeviceInitialized ? (
                        <Translation id="moduleHome.emptyState.deviceChecksRequired.button" />
                    ) : (
                        <Translation id="moduleHome.emptyState.uninitializedDevice.button" />
                    )}
                </Button>
            </VStack>
        </Card>
    );
};
