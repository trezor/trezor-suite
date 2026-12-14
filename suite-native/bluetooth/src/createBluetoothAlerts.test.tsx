import { Provider, createStore } from 'jotai';

import { bluetoothActions } from '@suite-common/bluetooth';
import { AlertRenderer, alertAtom, hideAlertAtom, showAlertAtom } from '@suite-native/alerts';
import { getTranslation } from '@suite-native/intl';
import {
    createStoreFromPreloadedState,
    renderWithStoreProvider,
    screen,
} from '@suite-native/test-utils-store';
import { addToastAtom, toastsAtom } from '@suite-native/toasts';
import { createMockDeps, mock } from '@trezor/dependency-injection';

import { type BluetoothAlertsDeps, createBluetoothAlerts } from './createBluetoothAlerts';

const setup = (isIos = false) => {
    const store = createStore();
    store.set(toastsAtom, []);
    const deps = createMockDeps<BluetoothAlertsDeps>({
        isIos,
        dispatch: createStoreFromPreloadedState().dispatch,
        showAlert: alert => store.set(showAlertAtom, alert),
        hideAlert: type => store.set(hideAlertAtom, type),
        showToast: toast => store.set(addToastAtom, toast),
        requestPermission: () => Promise.resolve(),
        openSettings: () => undefined,
        openBluetoothSettings: () => undefined,
        openLocationServicesSettings: () => undefined,
    });

    return { alerts: createBluetoothAlerts(deps), store, deps };
};

describe(createBluetoothAlerts.name, () => {
    it.each([
        ['denied', 'requestPermission'],
        ['blocked', 'openSettings'],
        ['disabled', 'openBluetoothSettings'],
        ['location-disabled', 'openLocationServicesSettings'],
    ] as const)('offers the correct action and Cancel on Android for %s', (status, action) => {
        const { alerts, store, deps } = setup();
        const cancel = mock<() => void>();
        alerts.showPairingStatus(status, cancel);
        const alert = store.get(alertAtom);
        expect(alert?.onPressPrimaryButton).toBe(deps[action]);
        alert?.onPressSecondaryButton?.();
        expect(cancel).toHaveBeenCalledTimes(1);
    });

    it('renders the translated alert through the same atoms as the UI', async () => {
        const { alerts, store } = setup();
        alerts.showPairingStatus('disabled', mock());
        await renderWithStoreProvider(
            <Provider store={store}>
                <AlertRenderer />
            </Provider>,
        );

        expect(
            screen.getByText(getTranslation('bluetooth.alerts.adapterDisabled.title')),
        ).toBeTruthy();
        expect(screen.getByText(getTranslation('generic.buttons.cancel'))).toBeTruthy();
    });

    it('hides only adapter alerts when Bluetooth is enabled', () => {
        const { alerts, store } = setup();
        alerts.showPairingStatus('disabled', mock());
        alerts.showPairingStatus('enabled', mock());
        expect(store.get(alertAtom)).toBeNull();

        alerts.showSystemUnpairingAlert();
        const unpairing = store.get(alertAtom);
        alerts.showPairingStatus('enabled', mock());
        expect(store.get(alertAtom)).toBe(unpairing);
    });

    it('deduplicates cancellation toasts and shows an alert for a pairing failure', () => {
        const { alerts, store, deps } = setup();
        alerts.showConnectionStatus('pairing-canceled');
        alerts.showConnectionStatus('pairing-canceled');
        expect(store.get(toastsAtom)).toHaveLength(1);
        expect(store.get(alertAtom)).toBeNull();

        alerts.showConnectionStatus('pairing-error');
        expect(store.get(alertAtom)?.onPressPrimaryButton).toBe(deps.openBluetoothSettings);
    });

    it('clears the unpairing request on either Android action', () => {
        const { alerts, store, deps } = setup();
        alerts.showSystemUnpairingAlert();
        store.get(alertAtom)?.onPressSecondaryButton?.();
        expect(deps.dispatch).toHaveBeenCalledWith(
            bluetoothActions.setIsDeviceOsUnpairingRequired(false),
        );
        expect(deps.openBluetoothSettings).not.toHaveBeenCalled();

        alerts.showSystemUnpairingAlert();
        store.get(alertAtom)?.onPressPrimaryButton?.();
        expect(deps.dispatch).toHaveBeenCalledTimes(2);
        expect(deps.openBluetoothSettings).toHaveBeenCalledTimes(1);
    });

    it('shows instructions and a single acknowledgment on iOS', () => {
        const { alerts, store, deps } = setup(true);
        alerts.showPairingStatus('disabled', mock());
        expect(store.get(alertAtom)?.secondaryButtonTitle).toBeUndefined();

        alerts.showConnectionStatus('pairing-error');
        expect(store.get(alertAtom)?.appendix).toBeDefined();
        alerts.showSystemUnpairingAlert();
        expect(store.get(alertAtom)?.appendix).toBeDefined();
        store.get(alertAtom)?.onPressPrimaryButton?.();
        expect(deps.dispatch).toHaveBeenCalledWith(
            bluetoothActions.setIsDeviceOsUnpairingRequired(false),
        );
        expect(deps.openBluetoothSettings).not.toHaveBeenCalled();
    });
});
