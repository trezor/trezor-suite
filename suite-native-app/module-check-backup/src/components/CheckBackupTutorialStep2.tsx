import { useNavigation } from '@react-navigation/native';

import { Button, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import {
    type DeviceCheckBackupStackParamList,
    DeviceCheckBackupStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { CheckBackupTutorialStep } from './CheckBackupTutorialStep';

const continueButtonContainerStyle = prepareNativeStyle(() => ({
    width: '100%',
}));

type NavigationProps = StackNavigationProps<
    DeviceCheckBackupStackParamList,
    DeviceCheckBackupStackRoutes.CheckBackupTutorial
>;

export const CheckBackupTutorialStep2 = () => {
    const { applyStyle } = useNativeStyles();

    const navigation = useNavigation<NavigationProps>();

    const navigateToCheckBackup = () => {
        navigation.navigate(DeviceCheckBackupStackRoutes.CheckBackup);
    };

    const navigateToSupportScreen = () => {
        navigation.navigate(DeviceCheckBackupStackRoutes.CheckBackupSupport);
    };

    return (
        <CheckBackupTutorialStep
            stepId="checkBackupTutorialStep2"
            callout={<Translation id="moduleCheckBackup.checkBackupTutorialScreen.step2.callout" />}
            title={<Translation id="moduleCheckBackup.checkBackupTutorialScreen.step2.title" />}
            description={
                <Translation id="moduleCheckBackup.checkBackupTutorialScreen.step2.description" />
            }
            continueButton={
                <VStack spacing="sp12" style={applyStyle(continueButtonContainerStyle)}>
                    <Button
                        onPress={navigateToCheckBackup}
                        testID="@device-check-backup/continue-button"
                    >
                        <Translation id="moduleCheckBackup.checkBackupTutorialScreen.step2.checkButton" />
                    </Button>
                    <Button intent="neutral" priority="secondary" onPress={navigateToSupportScreen}>
                        <Translation id="moduleCheckBackup.checkBackupTutorialScreen.step2.noBackupButton" />
                    </Button>
                </VStack>
            }
        />
    );
};
