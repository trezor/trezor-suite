import { Translation } from '@suite-native/intl';

import { type BluetoothPlatformAlerts } from './createBluetoothAlerts';

export type AndroidBluetoothPlatformAlertsDeps = {
    openBluetoothSettings: () => void;
};

/** Android opens the Bluetooth settings, where the user can pair, unpair or enable Bluetooth. */
export const createAndroidBluetoothPlatformAlerts = (
    deps: AndroidBluetoothPlatformAlertsDeps,
): BluetoothPlatformAlerts => ({
    pairingFailed: () => ({
        primaryButtonTitle: <Translation id="bluetooth.alerts.pairingFailed.primaryButton" />,
        onPressPrimaryButton: deps.openBluetoothSettings,
        secondaryButtonTitle: <Translation id="bluetooth.alerts.pairingFailed.secondaryButton" />,
    }),
    systemUnpairing: dismiss => ({
        primaryButtonTitle: <Translation id="bluetooth.alerts.systemUnpairing.primaryButton" />,
        onPressPrimaryButton: () => {
            dismiss();
            deps.openBluetoothSettings();
        },
        secondaryButtonTitle: <Translation id="bluetooth.alerts.systemUnpairing.secondaryButton" />,
        onPressSecondaryButton: dismiss,
    }),
    adapterDisabled: cancelButton => ({
        description: <Translation id="bluetooth.alerts.adapterDisabled.description.android" />,
        primaryButtonTitle: <Translation id="bluetooth.alerts.adapterDisabled.primaryButton" />,
        onPressPrimaryButton: deps.openBluetoothSettings,
        ...cancelButton,
    }),
});
