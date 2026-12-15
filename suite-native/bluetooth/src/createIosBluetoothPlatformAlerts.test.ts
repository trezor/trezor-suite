import { mock } from '@trezor/dependency-injection';

import { createIosBluetoothPlatformAlerts } from './createIosBluetoothPlatformAlerts';

describe(createIosBluetoothPlatformAlerts.name, () => {
    it('shows instructions and a single acknowledgment', () => {
        const platformAlerts = createIosBluetoothPlatformAlerts();
        const pairingFailed = platformAlerts.pairingFailed();
        expect(pairingFailed.appendix).toBeDefined();
        expect(pairingFailed.secondaryButtonTitle).toBeUndefined();

        const adapterDisabled = platformAlerts.adapterDisabled({
            secondaryButtonTitle: 'Cancel',
            onPressSecondaryButton: mock(),
        });
        expect(adapterDisabled.primaryButtonTitle).toBeDefined();
        expect(adapterDisabled.secondaryButtonTitle).toBeUndefined();
    });

    it('dismisses the system unpairing alert with its acknowledgment', () => {
        const dismiss = mock<() => void>();
        const alert = createIosBluetoothPlatformAlerts().systemUnpairing(dismiss);
        expect(alert.appendix).toBeDefined();
        expect(alert.secondaryButtonTitle).toBeUndefined();
        alert.onPressPrimaryButton?.();
        expect(dismiss).toHaveBeenCalledTimes(1);
    });
});
