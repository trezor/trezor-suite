import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { selectIsAnyDeviceSelected } from '@suite-common/device';
import { useAlert } from '@suite-native/alerts';
import { setWasDeviceOnboardingCancelled } from '@suite-native/device-onboarding';
import { useFirmware } from '@suite-native/firmware';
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

    const isAnyDeviceSelected = useSelector(selectIsAnyDeviceSelected);
    const { setIsFirmwareInstallationRunning } = useFirmware();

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
                if (isAnyDeviceSelected) {
                    setIsFirmwareInstallationRunning(false);
                    dispatch(setWasDeviceOnboardingCancelled(true));
                    navigation.popTo(RootStackRoutes.AppTabs, {
                        screen: AppTabsRoutes.HomeStack,
                        params: {
                            screen: HomeStackRoutes.Home,
                        },
                    });
                    TrezorConnect.cancel();
                }
            },
            onPressSecondaryButton: () => {
                handleContinueButtonPress?.();
            },
        });
    }, [
        dispatch,
        handleContinueButtonPress,
        isAnyDeviceSelected,
        navigation,
        setIsFirmwareInstallationRunning,
        showAlert,
        translate,
    ]);

    return { handleExitButtonPress };
};
