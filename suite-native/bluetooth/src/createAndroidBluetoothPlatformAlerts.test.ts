import { mock } from '@trezor/dependency-injection';

import {
    type AndroidBluetoothPlatformAlertsDeps,
    createAndroidBluetoothPlatformAlerts,
} from './createAndroidBluetoothPlatformAlerts';

const setup = () => {
    const calls: string[] = [];
    const deps: AndroidBluetoothPlatformAlertsDeps = {
        openBluetoothSettings: mock(() => {
            calls.push('openBluetoothSettings');
        }),
    };

    return { platformAlerts: createAndroidBluetoothPlatformAlerts(deps), deps, calls };
};

describe(createAndroidBluetoothPlatformAlerts.name, () => {
    it('opens the Bluetooth settings after a pairing failure', () => {
        const { platformAlerts, deps } = setup();
        const pairingFailed = platformAlerts.pairingFailed();
        expect(pairingFailed.secondaryButtonTitle).toBeDefined();
        pairingFailed.onPressPrimaryButton?.();
        expect(deps.openBluetoothSettings).toHaveBeenCalledTimes(1);
    });

    it('opens the Bluetooth settings and keeps Cancel for a disabled adapter', () => {
        const { platformAlerts, deps } = setup();
        const cancel = mock<() => void>();
        const alert = platformAlerts.adapterDisabled({
            secondaryButtonTitle: 'Cancel',
            onPressSecondaryButton: cancel,
        });
        alert.onPressPrimaryButton?.();
        expect(deps.openBluetoothSettings).toHaveBeenCalledTimes(1);
        alert.onPressSecondaryButton?.();
        expect(cancel).toHaveBeenCalledTimes(1);
    });

    it('dismisses the system unpairing alert with either action', () => {
        const { platformAlerts, deps, calls } = setup();
        const dismiss = mock<() => void>(() => {
            calls.push('dismiss');
        });
        const alert = platformAlerts.systemUnpairing(dismiss);

        alert.onPressSecondaryButton?.();
        expect(dismiss).toHaveBeenCalledTimes(1);
        expect(deps.openBluetoothSettings).not.toHaveBeenCalled();

        alert.onPressPrimaryButton?.();
        expect(calls).toEqual(['dismiss', 'dismiss', 'openBluetoothSettings']);
    });
});
