import { useCallback } from 'react';
import { useSharedValue } from 'react-native-reanimated';

import { useFocusEffect } from '@react-navigation/native';

import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { Screen } from '@suite-native/navigation';
import {
    SwipeableWalkthrough,
    SwipeableWalkthroughCloseButton,
    SwipeableWalkthroughScreenHeader,
} from '@suite-native/swipeable-walkthrough';
import { useServices } from '@trezor/dependency-injection';

import { useHandleCheckBackupExitButtonPress } from '../components/CheckBackupScreenWithExitButton';
import { CheckBackupTutorialStep1 } from '../components/CheckBackupTutorialStep1';
import { CheckBackupTutorialStep2 } from '../components/CheckBackupTutorialStep2';

export const DeviceCheckBackupTutorialScreen = () => {
    const handleExitButtonPress = useHandleCheckBackupExitButtonPress();
    const currentStepIndex = useSharedValue(0);
    const { analytics } = useServices(injectNativeAnalytics);

    useFocusEffect(
        useCallback(() => {
            analytics.report({
                type: events.deviceSettingsCheckBackupEnteredEvent.name,
            });
        }, [analytics]),
    );

    return (
        <Screen
            header={
                <SwipeableWalkthroughScreenHeader
                    onPressBack={handleExitButtonPress}
                    currentStepIndex={currentStepIndex}
                    CustomBackButton={SwipeableWalkthroughCloseButton}
                />
            }
            isScrollable={false}
            noHorizontalPadding
        >
            <SwipeableWalkthrough currentStepIndex={currentStepIndex}>
                <CheckBackupTutorialStep1 />
                <CheckBackupTutorialStep2 />
            </SwipeableWalkthrough>
        </Screen>
    );
};
