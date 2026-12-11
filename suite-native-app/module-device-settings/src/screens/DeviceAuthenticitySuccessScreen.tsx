import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectDeviceName,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { Box, Button, PictogramTitleHeader, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { Screen, ScreenHeader, useNavigateToInitialScreen } from '@suite-native/navigation';

export const DeviceAuthenticitySuccessScreen = () => {
    const navigateToInitialScreen = useNavigateToInitialScreen();
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const deviceName = useSelector((state: DeviceRootState) =>
        selectDeviceName(state, selectedDeviceKey),
    );

    return (
        <Screen
            header={<ScreenHeader closeActionType="close" closeAction={navigateToInitialScreen} />}
        >
            <VStack flex={1} spacing="sp32">
                <Box flex={1} justifyContent="center">
                    <PictogramTitleHeader
                        variant="success"
                        title={<Translation id="moduleDeviceSettings.authenticity.success.title" />}
                        titleVariant="headline-md"
                        subtitle={
                            <Translation
                                id="moduleDeviceSettings.authenticity.success.subtitle"
                                values={{ deviceName }}
                            />
                        }
                    />
                </Box>

                <Button
                    intent="brand"
                    priority="primary"
                    onPress={navigateToInitialScreen}
                    testID="@device-authenticity/close-button"
                >
                    <Translation id="generic.buttons.close" />
                </Button>
            </VStack>
        </Screen>
    );
};
