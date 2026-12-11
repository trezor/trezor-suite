import { useCallback } from 'react';
import { Platform } from 'react-native';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { bluetoothActions } from '@suite-common/bluetooth';
import {
    type DeviceRootState,
    acquireDeviceThunk,
    selectIsAnyPhysicalDeviceConnectedViaUsb,
    selectIsDeviceAuthorized,
    selectIsDeviceThpLocked,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import {
    AuthorizeDeviceStackRoutes,
    type HomeStackParamList,
    type HomeStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type StackToStackCompositeNavigationProps,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type NavigationProps = StackToStackCompositeNavigationProps<
    HomeStackParamList,
    HomeStackRoutes.Home,
    RootStackParamList
>;

export const useConnectDeviceHandler = () => {
    const { dispatch } = useServices(injectDispatch);
    const navigation = useNavigation<NavigationProps>();

    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const isDeviceAuthorized = useSelector((state: DeviceRootState) =>
        selectIsDeviceAuthorized(state, selectedDeviceKey),
    );
    const isDeviceThpLocked = useSelector((state: DeviceRootState) =>
        selectIsDeviceThpLocked(state, selectedDeviceKey),
    );
    const isAnyPhysicalDeviceConnectedViaUsb = useSelector(
        selectIsAnyPhysicalDeviceConnectedViaUsb,
    );

    const onConnectDevicePress = useCallback(() => {
        if (!isDeviceAuthorized || isDeviceThpLocked) {
            dispatch(acquireDeviceThunk({}));
        } else if (isAnyPhysicalDeviceConnectedViaUsb || Platform.OS === 'ios') {
            // Make sure auto-connect is enabled in case some device was manually disconnected.
            dispatch(bluetoothActions.enableAutoConnect());
            navigation.navigate(RootStackRoutes.AuthorizeDeviceStack, {
                screen: AuthorizeDeviceStackRoutes.TurnOnAndUnlockDevice,
            });
        } else {
            navigation.navigate(RootStackRoutes.AuthorizeDeviceStack, {
                screen: AuthorizeDeviceStackRoutes.ConnectDeviceCrossroads,
            });
        }
    }, [
        dispatch,
        isDeviceAuthorized,
        isDeviceThpLocked,
        isAnyPhysicalDeviceConnectedViaUsb,
        navigation,
    ]);

    return { onConnectDevicePress };
};
