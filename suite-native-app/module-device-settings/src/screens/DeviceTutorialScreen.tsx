import { Box, Button, IconList, IconListTextItem, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { DynamicScreenHeader, Screen } from '@suite-native/navigation';

import { useDeviceTutorial } from '../hooks/useDeviceTutorial';

export const DeviceTutorialScreen = () => {
    const { startDeviceTutorial } = useDeviceTutorial();

    return (
        <Screen
            header={
                <DynamicScreenHeader
                    title={<Translation id="moduleDeviceSettings.deviceTutorial.title" />}
                    subtitle={<Translation id="moduleDeviceSettings.deviceTutorial.subtitle" />}
                />
            }
        >
            <VStack justifyContent="space-between" flex={1}>
                <IconList textVariant="body-md-strong">
                    <IconListTextItem icon="trezorDevices">
                        <Translation id="moduleDeviceSettings.deviceTutorial.info.item1" />
                    </IconListTextItem>
                    <IconListTextItem icon="shieldCheck">
                        <Translation id="moduleDeviceSettings.deviceTutorial.info.item2" />
                    </IconListTextItem>
                </IconList>
                <Box>
                    <Button onPress={startDeviceTutorial} testID="@device-tutorial/start-button">
                        <Translation id="moduleDeviceSettings.deviceTutorial.info.startButton" />
                    </Button>
                </Box>
            </VStack>
        </Screen>
    );
};
