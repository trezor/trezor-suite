import { Linking, Platform } from 'react-native';

export const openBluetoothSettings = () => {
    if (Platform.OS === 'ios') {
        Linking.openURL('App-Prefs:Bluetooth');
    } else if (Platform.OS === 'android') {
        Linking.sendIntent('android.settings.BLUETOOTH_SETTINGS');
    }
};

export const openLocationServicesSettings = () => {
    if (Platform.OS === 'android') {
        Linking.sendIntent('android.settings.LOCATION_SOURCE_SETTINGS');
    }
};
