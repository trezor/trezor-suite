import { Box } from '@suite-native/atoms';
import { ContinueOnTrezorScreenContent } from '@suite-native/device';
import { Screen, ScreenHeader, useInterceptNativeNavigation } from '@suite-native/navigation';

import { useDeviceTutorial } from '../hooks/useDeviceTutorial';

export const DeviceTutorialContinueOnTrezorScreen = () => {
    const { closeTutorial } = useDeviceTutorial();

    useInterceptNativeNavigation({ onPress: closeTutorial });

    return (
        <Screen
            header={<ScreenHeader closeAction={closeTutorial} closeActionType="close" />}
            hasBottomInset={false}
            isScrollable={false}
        >
            <Box marginTop="sp8" flex={1}>
                <ContinueOnTrezorScreenContent titleTxKey="moduleDeviceSettings.deviceTutorial.continueOnTrezorTitle" />
            </Box>
        </Screen>
    );
};
