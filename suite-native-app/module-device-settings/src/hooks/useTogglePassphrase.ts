import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import {
    type DeviceRootState,
    selectIsDeviceProtectedByPassphrase,
    selectSelectedDevice,
} from '@suite-common/device';
import { useToast } from '@suite-native/toasts';
import TrezorConnect from '@trezor/connect';

export const useTogglePassphrase = () => {
    const navigation = useNavigation();
    const { showToast } = useToast();

    // TODO(device-key): Use the device the settings stack was opened for, so the toggle cannot
    // reach a device selected after the screen opened.
    const device = useSelector(selectSelectedDevice);
    const isPassphraseEnabled = useSelector((state: DeviceRootState) =>
        selectIsDeviceProtectedByPassphrase(state, device?.key),
    );

    const togglePassphrase = async () => {
        if (!device) {
            return;
        }

        const response = await TrezorConnect.applySettings({
            device: {
                path: device.path,
            },
            use_passphrase: !isPassphraseEnabled,
        });
        navigation.goBack();

        if (!response.success) {
            showToast({
                intent: 'neutral',
                message: response.error.message,
                icon: 'check',
            });
        }
    };

    return { togglePassphrase };
};
