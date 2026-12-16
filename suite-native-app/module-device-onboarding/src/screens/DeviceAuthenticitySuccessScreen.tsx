import { useSelector } from 'react-redux';

import {
    selectDeviceName,
    selectDeviceUnavailableCapabilities,
    selectIsDeviceInitialized,
} from '@suite-common/device';
import { Box, Button, PictogramTitleHeader, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import {
    type DeviceOnboardingStackParamList,
    DeviceOnboardingStackRoutes,
    type StackProps,
    useNavigateToInitialScreen,
} from '@suite-native/navigation';

import { DeviceOnboardingScreenWithExitButton } from '../components/DeviceOnboardingScreenWithExitButton';

export const DeviceAuthenticitySuccessScreen = ({
    navigation,
}: StackProps<
    DeviceOnboardingStackParamList,
    DeviceOnboardingStackRoutes.DeviceAuthenticitySuccess
>) => {
    const isDeviceInitialized = useSelector(selectIsDeviceInitialized);
    const deviceUnavailableCapabilities = useSelector(selectDeviceUnavailableCapabilities);
    const isDeviceTutorialSupported = !deviceUnavailableCapabilities?.tutorial;
    const navigateToInitialScreen = useNavigateToInitialScreen();

    const deviceName = useSelector(selectDeviceName);

    const handleContinueButtonPress = () => {
        if (isDeviceInitialized) {
            navigateToInitialScreen();
        } else if (isDeviceTutorialSupported) {
            navigation.navigate(DeviceOnboardingStackRoutes.DeviceTutorial);
        } else {
            navigation.navigate(DeviceOnboardingStackRoutes.CreateOrRecoverCrossroads);
        }
    };

    return (
        <DeviceOnboardingScreenWithExitButton>
            <VStack flex={1} spacing="sp32">
                <Box flex={1} justifyContent="center">
                    <PictogramTitleHeader
                        variant="success"
                        title={
                            <Translation id="moduleDeviceOnboarding.deviceAuthenticitySuccessScreen.title" />
                        }
                        titleVariant="headline-md"
                        subtitle={
                            <Translation
                                id="moduleDeviceOnboarding.deviceAuthenticitySuccessScreen.subtitle"
                                values={{ deviceName }}
                            />
                        }
                    />
                </Box>

                <Button
                    onPress={handleContinueButtonPress}
                    testID="@device-authenticity/continue-button"
                >
                    <Translation id="generic.buttons.continue" />
                </Button>
            </VStack>
        </DeviceOnboardingScreenWithExitButton>
    );
};
