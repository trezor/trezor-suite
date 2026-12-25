import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { selectSelectedDevice } from '@suite-common/device';
import { useAlert } from '@suite-native/alerts';
import { setWasDeviceOnboardingCancelled } from '@suite-native/device-onboarding';
import { nativeFirmwareActions } from '@suite-native/firmware';
import { useTranslate } from '@suite-native/intl';
import {
    AppTabsRoutes,
    type DeviceOnboardingStackParamList,
    type DeviceOnboardingStackRoutes,
    HomeStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type StackToStackCompositeNavigationProps,
} from '@suite-native/navigation';
import TrezorConnect from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type NavigationProps = StackToStackCompositeNavigationProps<
    DeviceOnboardingStackParamList,
    DeviceOnboardingStackRoutes,
    RootStackParamList
>;
export const useExitAlert = (handleContinueButtonPress?: () => void) => {
    const { dispatch } = useServices(injectDispatch);

    const navigation = useNavigation<NavigationProps>();

    const { showAlert } = useAlert();

    const { translate } = useTranslate();

    const selectedDevice = useSelector(selectSelectedDevice);

    const handleExitButtonPress = useCallback(() => {
        showAlert({
            title: translate('moduleDeviceOnboarding.cancelOnboardingAlert.title'),
            description: translate('moduleDeviceOnboarding.cancelOnboardingAlert.description'),
            primaryButtonTitle: translate(
                'moduleDeviceOnboarding.cancelOnboardingAlert.cancelButton',
            ),
            primaryButtonColorProps: { intent: 'critical', priority: 'primary' },
            secondaryButtonTitle: translate(
                'moduleDeviceOnboarding.cancelOnboardingAlert.continueButton',
            ),
            secondaryButtonColorProps: { intent: 'critical', priority: 'secondary' },
            onPressPrimaryButton: () => {
                // Cancel before releasing discovery, which can start a new Connect call.
                if (selectedDevice) TrezorConnect.cancel();

                dispatch(setWasDeviceOnboardingCancelled(true));
                dispatch(nativeFirmwareActions.setIsFirmwareInstallationRunning(false));
                navigation.popTo(RootStackRoutes.AppTabs, {
                    screen: AppTabsRoutes.HomeStack,
                    params: {
                        screen: HomeStackRoutes.Home,
                    },
                });
            },
            onPressSecondaryButton: () => {
                handleContinueButtonPress?.();
            },
        });
    }, [dispatch, handleContinueButtonPress, navigation, selectedDevice, showAlert, translate]);

    return { handleExitButtonPress };
};
