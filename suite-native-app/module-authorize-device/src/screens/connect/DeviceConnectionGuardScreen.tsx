import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { useFocusEffect } from '@react-navigation/native';

import {
    type DeviceRootState,
    selectIsBluetoothSupportedByDevice,
    selectIsDeviceAuthorized,
    selectIsDeviceConnected,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { selectBluetoothPermissionStatus } from '@suite-native/bluetooth';
import {
    ConnectAndUnlockDeviceScreenContent,
    TurnOnAndUnlockDeviceScreenContent,
} from '@suite-native/device';
import { ConnectDeviceScreenHeader } from '@suite-native/device-authorization';
import {
    type AuthorizeDeviceStackParamList,
    type AuthorizeDeviceStackRoutes,
    type RootStackParamList,
    Screen,
    type StackToStackCompositeScreenProps,
} from '@suite-native/navigation';

export const DeviceConnectionGuardScreen = ({
    navigation,
    route: { params },
}: StackToStackCompositeScreenProps<
    AuthorizeDeviceStackParamList,
    AuthorizeDeviceStackRoutes.DeviceConnectionGuard,
    RootStackParamList
>) => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const isDeviceConnected = useSelector((state: DeviceRootState) =>
        selectIsDeviceConnected(state, selectedDeviceKey),
    );
    const isDeviceAuthorized = useSelector((state: DeviceRootState) =>
        selectIsDeviceAuthorized(state, selectedDeviceKey),
    );
    const bluetoothPermissionStatus = useSelector(selectBluetoothPermissionStatus);
    const isBluetoothSupportedByDevice = useSelector((state: DeviceRootState) =>
        selectIsBluetoothSupportedByDevice(state, selectedDeviceKey),
    );

    const isBluetoothVariantVisible =
        bluetoothPermissionStatus === 'granted' && isBluetoothSupportedByDevice;

    useFocusEffect(
        useCallback(() => {
            if (isDeviceConnected && isDeviceAuthorized) {
                navigation.goBack();
            }
        }, [isDeviceConnected, isDeviceAuthorized, navigation]),
    );

    return (
        <Screen
            header={
                <ConnectDeviceScreenHeader
                    deviceKey={selectedDeviceKey}
                    onCancelNavigationTarget={params?.onCancelNavigationTarget}
                />
            }
            isScrollable={false}
        >
            {isBluetoothVariantVisible ? (
                <TurnOnAndUnlockDeviceScreenContent />
            ) : (
                <ConnectAndUnlockDeviceScreenContent />
            )}
        </Screen>
    );
};
