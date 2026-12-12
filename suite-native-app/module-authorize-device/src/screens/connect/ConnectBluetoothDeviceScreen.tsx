import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { events } from '@suite-common/analytics';
import { injectNativeAnalytics } from '@suite-native/analytics';
import {
    type BluetoothDevice,
    BluetoothDeviceList,
    type NativeBluetoothRootState,
    injectBluetoothService,
    selectKnownBluetoothDevices,
    selectNearbyPairableBluetoothDevices,
} from '@suite-native/bluetooth';
import {
    type AuthorizeDeviceStackParamList,
    type AuthorizeDeviceStackRoutes,
    Screen,
    type StackNavigationProps,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';

import { BluetoothDeviceScreenHeader } from '../../components/connect/BluetoothDeviceScreenHeader';

type NavigationProps = StackNavigationProps<
    AuthorizeDeviceStackParamList,
    AuthorizeDeviceStackRoutes.ConnectBluetoothDevice
>;

export const ConnectBluetoothDeviceScreen = () => {
    const navigation = useNavigation<NavigationProps>();
    const { analytics, bluetoothService } = useServices(
        injectNativeAnalytics,
        injectBluetoothService,
    );

    // Once a device is connected, it's added to known devices and thus disappears from the list
    // before the transition to the next screen finishes. This ensures it doesn't feel glitchy.
    const [knownBluetoothDevices] = useState(useSelector(selectKnownBluetoothDevices));
    const nearbyPairableBluetoothDevices = useSelector((state: NativeBluetoothRootState) =>
        selectNearbyPairableBluetoothDevices(state, knownBluetoothDevices),
    );

    const handleDeviceButtonPress = (device: BluetoothDevice) => {
        analytics.report({
            type: events.deviceConnectionDeviceFoundEvent.name,
            payload: {
                option: 'connect',
            },
        });
        void bluetoothService.connect(device.id);
    };

    useEffect(() => {
        if (nearbyPairableBluetoothDevices.length === 0) {
            navigation.goBack();
        }
    }, [nearbyPairableBluetoothDevices, navigation]);

    return (
        <Screen header={<BluetoothDeviceScreenHeader />}>
            <BluetoothDeviceList
                variant="connect"
                devices={nearbyPairableBluetoothDevices}
                onDeviceButtonPress={handleDeviceButtonPress}
            />
        </Screen>
    );
};
