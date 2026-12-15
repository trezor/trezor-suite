import { bluetoothActions } from '@suite-common/bluetooth';
import { createStoreFromPreloadedState } from '@suite-native/test-utils-store';
import { createMockDeps, mock } from '@trezor/dependency-injection';

import { type BluetoothAlertsDeps, createBluetoothAlerts } from './createBluetoothAlerts';

const setup = () => {
    const deps = createMockDeps<BluetoothAlertsDeps>({
        dispatch: createStoreFromPreloadedState().dispatch,
        bluetoothPlatformAlerts: {
            pairingFailed: () => ({ primaryButtonTitle: 'pairing failed' }),
            systemUnpairing: dismiss => ({
                primaryButtonTitle: 'dismiss',
                onPressPrimaryButton: dismiss,
            }),
            adapterDisabled: cancelButton => ({
                description: 'adapter disabled',
                primaryButtonTitle: 'open settings',
                ...cancelButton,
            }),
        },
        showAlert: () => undefined,
        hideAlert: () => undefined,
        showToast: () => undefined,
        requestPermission: () => Promise.resolve(),
        openSettings: () => undefined,
        openLocationServicesSettings: () => undefined,
    });

    const getShownAlert = () => deps.showAlert.mock.calls.at(-1)?.[0];

    return { alerts: createBluetoothAlerts(deps), getShownAlert, deps };
};

describe(createBluetoothAlerts.name, () => {
    it.each([
        ['denied', 'requestPermission'],
        ['blocked', 'openSettings'],
        ['location-disabled', 'openLocationServicesSettings'],
    ] as const)('offers the correct action and Cancel for %s', (status, action) => {
        const { alerts, getShownAlert, deps } = setup();
        const cancel = mock<() => void>();
        alerts.showPairingStatus(status, cancel);
        const alert = getShownAlert();
        alert?.onPressPrimaryButton?.();
        expect(deps[action]).toHaveBeenCalledTimes(1);
        alert?.onPressSecondaryButton?.();
        expect(cancel).toHaveBeenCalledTimes(1);
    });

    it('offers Cancel to the platform alert for a disabled adapter', () => {
        const { alerts, getShownAlert } = setup();
        const cancel = mock<() => void>();
        alerts.showPairingStatus('disabled', cancel);
        const alert = getShownAlert();
        expect(alert?.description).toBe('adapter disabled');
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

    it('deduplicates cancellation toasts and shows the platform alert for a pairing failure', () => {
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
        expect(getShownAlert()?.title).toBeDefined();
        expect(getShownAlert()?.primaryButtonTitle).toBe('pairing failed');
    });

    it('lets the platform alert clear the unpairing request', () => {
        const { alerts, getShownAlert, deps } = setup();
        alerts.showSystemUnpairingAlert();
        expect(deps.dispatch).not.toHaveBeenCalled();
        getShownAlert()?.onPressPrimaryButton?.();
        expect(deps.dispatch).toHaveBeenCalledWith(
            bluetoothActions.setIsDeviceOsUnpairingRequired(false),
        );
    });
});
