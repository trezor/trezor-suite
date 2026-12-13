import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { useFocusEffect } from '@react-navigation/native';

import { selectSelectedDevice } from '@suite-common/device';
import { ContinueOnTrezorScreenContent } from '@suite-native/device';
import { requestPrioritizedDeviceAccess } from '@suite-native/device-mutex';
import {
    type DeviceOnboardingStackParamList,
    DeviceOnboardingStackRoutes,
    type StackProps,
    useInterceptNativeNavigation,
} from '@suite-native/navigation';
import TrezorConnect from '@trezor/connect';
import { useCurrentRef } from '@trezor/react-utils';

import { DeviceOnboardingScreenWithExitButton } from '../components/DeviceOnboardingScreenWithExitButton';

export const DeviceTutorialScreen = ({
    navigation,
}: StackProps<DeviceOnboardingStackParamList, DeviceOnboardingStackRoutes.DeviceTutorial>) => {
    const device = useSelector(selectSelectedDevice);
    const deviceRef = useCurrentRef(device);
    useInterceptNativeNavigation();

    useFocusEffect(
        useCallback(() => {
            const showTutorial = async () => {
                await requestPrioritizedDeviceAccess(() =>
                    TrezorConnect.showDeviceTutorial({ device: deviceRef.current }),
                );
                navigation.replace(DeviceOnboardingStackRoutes.CreateOrRecoverCrossroads);
            };
            showTutorial();
        }, [navigation, deviceRef]),
    );

    const handleSkipTutorial = () => {
        TrezorConnect.cancel();
    };

    return (
        <DeviceOnboardingScreenWithExitButton>
            <ContinueOnTrezorScreenContent
                titleTxKey="moduleDeviceOnboarding.deviceTutorialScreen.title"
                actionLabelTxKey="moduleDeviceOnboarding.deviceTutorialScreen.actionLabel"
                onActionPress={handleSkipTutorial}
            />
        </DeviceOnboardingScreenWithExitButton>
    );
};
