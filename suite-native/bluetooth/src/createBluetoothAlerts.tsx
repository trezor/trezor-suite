import { bluetoothActions } from '@suite-common/bluetooth';
import { type Alert, type AlertType } from '@suite-native/alerts';
import { Translation } from '@suite-native/intl';
import { type ToastWithoutId } from '@suite-native/toasts';
import { type DispatchDep } from '@trezor/redux-utils';

import { type ConnectionListener, type PairingStatus } from './createBluetoothService';

export type BluetoothAlertsDeps = DispatchDep &
    BluetoothPlatformAlertsDep & {
        showAlert: (alert: Alert) => void;
        hideAlert: (type: AlertType) => void;
        showToast: (toast: ToastWithoutId) => void;
        requestPermission: () => Promise<void>;
        openSettings: () => void;
        openLocationServicesSettings: () => void;
    };

/** The alert and toast presenters, provided by the app that owns the UI state. */
export type BluetoothFeedbackDeps = Pick<
    BluetoothAlertsDeps,
    'showAlert' | 'hideAlert' | 'showToast'
>;

export type BluetoothAlerts = {
    showPairingStatus: (status: PairingStatus, onCancel: () => void) => void;
    showConnectionStatus: ConnectionListener;
    showSystemUnpairingAlert: () => void;
};

export type BluetoothAlertsDep = { bluetoothAlerts: BluetoothAlerts };

export type AlertCancelButton = Pick<Alert, 'secondaryButtonTitle' | 'onPressSecondaryButton'>;

/**
 * The platform specific parts of the Bluetooth alerts, merged into the shared title and
 * description of each alert.
 * @serviceContract
 */
export type BluetoothPlatformAlerts = {
    pairingFailed: () => Alert;
    systemUnpairing: (dismiss: () => void) => Alert;
    adapterDisabled: (cancelButton: AlertCancelButton) => Alert;
};

export type BluetoothPlatformAlertsDep = { bluetoothPlatformAlerts: BluetoothPlatformAlerts };

export const createBluetoothAlerts = (deps: BluetoothAlertsDeps): BluetoothAlerts => {
    // Toasts have no key and the toast queue drops a message identical to one already shown, so
    // reusing this element keeps repeated cancellations from stacking up toasts.
    const pairingCanceled = <Translation id="bluetooth.toasts.pairingCanceled" />;

    const showConnectionStatus: ConnectionListener = status => {
        if (status === 'pairing-canceled') {
            deps.showToast({ message: pairingCanceled, intent: 'neutral' });

            return;
        }

        deps.showAlert({
            title: <Translation id="bluetooth.alerts.pairingFailed.title" />,
            description: <Translation id="bluetooth.alerts.pairingFailed.description" />,
            ...deps.bluetoothPlatformAlerts.pairingFailed(),
        });
    };

    const showSystemUnpairingAlert = () => {
        const dismiss = () => {
            deps.dispatch(bluetoothActions.setIsDeviceOsUnpairingRequired(false));
        };
        deps.showAlert({
            title: <Translation id="bluetooth.alerts.systemUnpairing.title" />,
            description: <Translation id="bluetooth.alerts.systemUnpairing.description" />,
            ...deps.bluetoothPlatformAlerts.systemUnpairing(dismiss),
        });
    };

    const showPairingStatus: BluetoothAlerts['showPairingStatus'] = (status, onCancel) => {
        const cancel: AlertCancelButton = {
            secondaryButtonTitle: <Translation id="generic.buttons.cancel" />,
            onPressSecondaryButton: onCancel,
        };

        switch (status) {
            case 'enabled':
                return deps.hideAlert('bluetoothAdapter');
            case 'denied':
                return deps.showAlert({
                    type: 'bluetoothAdapter',
                    title: <Translation id="bluetooth.alerts.permissionDenied.title" />,
                    description: <Translation id="bluetooth.alerts.permissionDenied.description" />,
                    primaryButtonTitle: (
                        <Translation id="bluetooth.alerts.permissionDenied.primaryButton" />
                    ),
                    onPressPrimaryButton: deps.requestPermission,
                    ...cancel,
                });
            case 'blocked':
                return deps.showAlert({
                    type: 'bluetoothAdapter',
                    title: <Translation id="bluetooth.alerts.permissionBlocked.title" />,
                    description: (
                        <Translation id="bluetooth.alerts.permissionBlocked.description" />
                    ),
                    primaryButtonTitle: (
                        <Translation id="bluetooth.alerts.permissionBlocked.primaryButton" />
                    ),
                    onPressPrimaryButton: deps.openSettings,
                    ...cancel,
                });
            case 'disabled':
                return deps.showAlert({
                    type: 'bluetoothAdapter',
                    title: <Translation id="bluetooth.alerts.adapterDisabled.title" />,
                    ...deps.bluetoothPlatformAlerts.adapterDisabled(cancel),
                });
            case 'location-disabled':
                return deps.showAlert({
                    title: <Translation id="bluetooth.alerts.locationServicesDisabled.title" />,
                    description: (
                        <Translation id="bluetooth.alerts.locationServicesDisabled.description" />
                    ),
                    primaryButtonTitle: (
                        <Translation id="bluetooth.alerts.locationServicesDisabled.primaryButton" />
                    ),
                    onPressPrimaryButton: deps.openLocationServicesSettings,
                    ...cancel,
                });
        }
    };

    return { showPairingStatus, showConnectionStatus, showSystemUnpairingAlert };
};

export const injectBluetoothAlerts = (services: BluetoothAlertsDep): BluetoothAlertsDep => ({
    bluetoothAlerts: services.bluetoothAlerts,
});
