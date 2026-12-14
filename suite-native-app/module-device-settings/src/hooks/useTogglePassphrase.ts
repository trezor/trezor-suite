import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import {
    type DeviceRootState,
    selectDeviceByKey,
    selectIsDeviceProtectedByPassphrase,
} from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { useToast } from '@suite-native/toasts';
import TrezorConnect from '@trezor/connect';

// `deviceKey` names the device the passphrase flow was opened for, so that the toggle cannot reach
// a device selected later.
export const useTogglePassphrase = (deviceKey: DeviceKey | undefined) => {
    const navigation = useNavigation();
    const { showToast } = useToast();

    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const isPassphraseEnabled = useSelector((state: DeviceRootState) =>
        selectIsDeviceProtectedByPassphrase(state, deviceKey),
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
