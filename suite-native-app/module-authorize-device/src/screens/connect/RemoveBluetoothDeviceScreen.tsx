import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import {
    type BluetoothDevice,
    BluetoothDeviceList,
    injectBluetoothService,
    selectKnownBluetoothDevices,
} from '@suite-native/bluetooth';
import {
    type AuthorizeDeviceStackParamList,
    AuthorizeDeviceStackRoutes,
    Screen,
    type StackNavigationProps,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';

import { BluetoothDeviceScreenHeader } from '../../components/connect/BluetoothDeviceScreenHeader';

type NavigationProps = StackNavigationProps<
    AuthorizeDeviceStackParamList,
    AuthorizeDeviceStackRoutes.RemoveBluetoothDevice
>;

export const RemoveBluetoothDeviceScreen = () => {
    const { bluetoothService } = useServices(injectBluetoothService);
    const navigation = useNavigation<NavigationProps>();

    const knownBluetoothDevices = useSelector(selectKnownBluetoothDevices);

    const onDeviceButtonPress = (device: BluetoothDevice) => {
        bluetoothService.removeKnownBluetoothDevice(device.id);
        navigation.replace(AuthorizeDeviceStackRoutes.TurnOnAndUnlockDevice);
    };

    return (
        <Screen header={<BluetoothDeviceScreenHeader />}>
            <BluetoothDeviceList
                variant="remove"
                devices={knownBluetoothDevices}
                onDeviceButtonPress={onDeviceButtonPress}
            />
        </Screen>
    );
};
