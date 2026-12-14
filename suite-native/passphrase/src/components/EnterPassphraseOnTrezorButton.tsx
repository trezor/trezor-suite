import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectDeviceByKey,
    selectDeviceInternalModel,
} from '@suite-common/device';
import { submitPassphraseThunk } from '@suite-common/wallet-core';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { Button } from '@suite-native/atoms';
import {
    selectPassphraseRequestDeviceKey,
    selectPassphraseRequestId,
} from '@suite-native/device-authorization';
import { deviceModelToIconName } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

export const EnterPassphraseOnTrezorButton = () => {
    // The device that asks for the passphrase, which need not be the selected one.
    const deviceKey = useSelector(selectPassphraseRequestDeviceKey);
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const { analytics, dispatch } = useServices(injectNativeAnalytics, injectDispatch);
    const deviceModel = useSelector((state: DeviceRootState) =>
        selectDeviceInternalModel(state, deviceKey),
    );
    const requestId = useSelector(selectPassphraseRequestId);

    const handleSubmitOnDevice = () => {
        analytics.report({ type: events.passphraseEnterOnTrezorEvent.name });
        if (!device) return;
        dispatch(
            submitPassphraseThunk({ device, passphrase: '', passphraseOnDevice: true, requestId }),
        );
    };

    if (!deviceModel || !device) return null;

    return (
        <Button
            onPress={handleSubmitOnDevice}
            intent="neutral"
            priority="secondary"
            iconLeft={deviceModelToIconName(deviceModel)}
            testID="@passphrase/enterOnTrezorButton"
        >
            <Translation id="modulePassphrase.enterPassphraseOnTrezor.button" />
        </Button>
    );
};
