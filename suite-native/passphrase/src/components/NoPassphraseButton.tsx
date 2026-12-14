import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectDeviceInternalModel,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { Button } from '@suite-native/atoms';
import { selectPassphraseRequestId } from '@suite-native/device-authorization';
import { Translation } from '@suite-native/intl';
import { useNavigateToInitialScreen } from '@suite-native/navigation';
import TrezorConnect, { UI_RESPONSE } from '@trezor/connect';

export const NoPassphraseButton = () => {
    // TODO(device-key): Use the device that sent the passphrase request; Connect can request a
    // passphrase from a device that is not selected.
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const deviceModel = useSelector((state: DeviceRootState) =>
        selectDeviceInternalModel(state, selectedDeviceKey),
    );
    const requestId = useSelector(selectPassphraseRequestId);

    const navigateToInitialScreen = useNavigateToInitialScreen();
    const handleSubmitOnDevice = () => {
        TrezorConnect.uiResponse({
            type: UI_RESPONSE.RECEIVE_PASSPHRASE,
            payload: {
                value: '',
                passphraseOnDevice: false,
            },
            requestId,
        });
        navigateToInitialScreen();
    };

    if (!deviceModel) return null;

    return (
        <Button
            onPress={handleSubmitOnDevice}
            intent="neutral"
            priority="secondary"
            iconLeft="arrowRight"
        >
            <Translation id="modulePassphrase.noPassphrase.button" />
        </Button>
    );
};
