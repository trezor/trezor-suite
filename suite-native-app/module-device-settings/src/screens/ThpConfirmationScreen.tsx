import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { useFocusEffect, useNavigation } from '@react-navigation/native';

import {
    type DeviceRootState,
    selectIsDeviceThpLocked,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { selectThpAutoconnectStep, selectThpStep } from '@suite-common/thp';
import { Box } from '@suite-native/atoms';
import { ContinueOnTrezorScreenContent } from '@suite-native/device';
import { nativeFirmwareActions } from '@suite-native/firmware';
import {
    type FirmwareUpdateStackParamList,
    type FirmwareUpdateStackRoutes,
    Screen,
    type StackNavigationProps,
    useInterceptNativeNavigation,
    useNavigateToInitialScreen,
} from '@suite-native/navigation';
import { useThpAutoconnectAlert } from '@suite-native/thp';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type NavigationProp = StackNavigationProps<
    FirmwareUpdateStackParamList,
    FirmwareUpdateStackRoutes.ThpConfirmation
>;

export const ThpConfirmationScreen = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { showEnableThpAutoconnectAlert } = useThpAutoconnectAlert(selectedDeviceKey);
    const navigateToInitialScreen = useNavigateToInitialScreen();
    const navigation = useNavigation<NavigationProp>();
    const { dispatch } = useServices(injectDispatch);

    const thpStep = useSelector(selectThpStep);
    const thpAutoconnectStep = useSelector(selectThpAutoconnectStep);
    const isDeviceThpLocked = useSelector((state: DeviceRootState) =>
        selectIsDeviceThpLocked(state, selectedDeviceKey),
    );

    useInterceptNativeNavigation();

    useFocusEffect(
        useCallback(() => {
            if (thpStep === 'BeforeConnectionInfo') {
                navigation.goBack();
            } else if (thpAutoconnectStep === 'AutoconnectInfo') {
                showEnableThpAutoconnectAlert();
            } else if (thpAutoconnectStep === null && !isDeviceThpLocked) {
                dispatch(nativeFirmwareActions.setIsFirmwareInstallationRunning(false));
                navigateToInitialScreen();
            }
        }, [
            thpStep,
            thpAutoconnectStep,
            isDeviceThpLocked,
            navigation,
            dispatch,
            showEnableThpAutoconnectAlert,
            navigateToInitialScreen,
        ]),
    );

    return (
        <Screen isScrollable={false} noBottomPadding={true} hasBottomInset={false}>
            <Box marginTop="sp64" flex={1}>
                <ContinueOnTrezorScreenContent />
            </Box>
        </Screen>
    );
};
