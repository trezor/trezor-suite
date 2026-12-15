import { bluetoothActions } from '@suite-common/bluetooth';
import { createStoreFromPreloadedState } from '@suite-native/test-utils-store';
import { createMockDeps, mock } from '@trezor/dependency-injection';

import { type BluetoothAlertsDeps, createBluetoothAlerts } from './createBluetoothAlerts';

const setup = (isIos = false) => {
    const deps = createMockDeps<BluetoothAlertsDeps>({
        isIos,
        dispatch: createStoreFromPreloadedState().dispatch,
        showAlert: () => undefined,
        hideAlert: () => undefined,
        showToast: () => undefined,
        requestPermission: () => Promise.resolve(),
        openSettings: () => undefined,
        openBluetoothSettings: () => undefined,
        openLocationServicesSettings: () => undefined,
    });

    const getShownAlert = () => deps.showAlert.mock.calls.at(-1)?.[0];

    return { alerts: createBluetoothAlerts(deps), getShownAlert, deps };
};

describe(createBluetoothAlerts.name, () => {
    it.each([
        ['denied', 'requestPermission'],
        ['blocked', 'openSettings'],
        ['disabled', 'openBluetoothSettings'],
        ['location-disabled', 'openLocationServicesSettings'],
    ] as const)('offers the correct action and Cancel on Android for %s', (status, action) => {
        const { alerts, getShownAlert, deps } = setup();
        const cancel = mock<() => void>();
        alerts.showPairingStatus(status, cancel);
        const alert = getShownAlert();
        alert?.onPressPrimaryButton?.();
        expect(deps[action]).toHaveBeenCalledTimes(1);
        alert?.onPressSecondaryButton?.();
        expect(cancel).toHaveBeenCalledTimes(1);
    });

    it('hides only adapter alerts when Bluetooth is enabled', () => {
        const { alerts, getShownAlert, deps } = setup();
        alerts.showPairingStatus('disabled', mock());
        expect(getShownAlert()?.type).toBe('bluetoothAdapter');
        alerts.showPairingStatus('enabled', mock());
        expect(deps.hideAlert).toHaveBeenCalledWith('bluetoothAdapter');

        alerts.showSystemUnpairingAlert();
        expect(getShownAlert()?.type).toBeUndefined();
    });

    it('deduplicates cancellation toasts and shows an alert for a pairing failure', () => {
        const { alerts, getShownAlert, deps } = setup();
        alerts.showConnectionStatus('pairing-canceled');
        alerts.showConnectionStatus('pairing-canceled');
        // The toast queue drops a message identical to one already shown.
        expect(deps.showToast).toHaveBeenCalledTimes(2);
        const [first, second] = deps.showToast.mock.calls.map(([toast]) => toast.message);
        expect(first).toBeDefined();
        expect(second).toBe(first);
        expect(deps.showAlert).not.toHaveBeenCalled();

        alerts.showConnectionStatus('pairing-error');
        getShownAlert()?.onPressPrimaryButton?.();
        expect(deps.openBluetoothSettings).toHaveBeenCalledTimes(1);
    });

    it('clears the unpairing request on either Android action', () => {
        const { alerts, getShownAlert, deps } = setup();
        alerts.showSystemUnpairingAlert();
        getShownAlert()?.onPressSecondaryButton?.();
        expect(deps.dispatch).toHaveBeenCalledWith(
            bluetoothActions.setIsDeviceOsUnpairingRequired(false),
        );
        expect(deps.openBluetoothSettings).not.toHaveBeenCalled();

        alerts.showSystemUnpairingAlert();
        getShownAlert()?.onPressPrimaryButton?.();
        expect(deps.dispatch).toHaveBeenCalledTimes(2);
        expect(deps.openBluetoothSettings).toHaveBeenCalledTimes(1);
    });

    it('shows instructions and a single acknowledgment on iOS', () => {
        const { alerts, getShownAlert, deps } = setup(true);
        alerts.showPairingStatus('disabled', mock());
        expect(getShownAlert()).toBeDefined();
        expect(getShownAlert()?.secondaryButtonTitle).toBeUndefined();

        alerts.showConnectionStatus('pairing-error');
        expect(getShownAlert()?.appendix).toBeDefined();
        alerts.showSystemUnpairingAlert();
        expect(getShownAlert()?.appendix).toBeDefined();
        getShownAlert()?.onPressPrimaryButton?.();
        expect(deps.dispatch).toHaveBeenCalledWith(
            bluetoothActions.setIsDeviceOsUnpairingRequired(false),
        );
        expect(deps.openBluetoothSettings).not.toHaveBeenCalled();
    });
});
