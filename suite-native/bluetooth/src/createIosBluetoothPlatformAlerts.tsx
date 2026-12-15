import { Translation } from '@suite-native/intl';

import { SystemUnpairingAlertIosInstructions } from './components/SystemUnpairingAlertIosInstructions';
import { type BluetoothPlatformAlerts } from './createBluetoothAlerts';

/** iOS cannot open the Bluetooth settings, so it shows instructions with a single acknowledgment. */
export const createIosBluetoothPlatformAlerts = (): BluetoothPlatformAlerts => ({
    pairingFailed: () => ({
        appendix: <SystemUnpairingAlertIosInstructions />,
        primaryButtonTitle: <Translation id="generic.buttons.gotIt" />,
    }),
    systemUnpairing: dismiss => ({
        textAlign: 'left',
        appendix: <SystemUnpairingAlertIosInstructions />,
        primaryButtonTitle: <Translation id="generic.buttons.gotIt" />,
        onPressPrimaryButton: dismiss,
    }),
    adapterDisabled: () => ({
        description: <Translation id="bluetooth.alerts.adapterDisabled.description.ios" />,
        primaryButtonTitle: <Translation id="generic.buttons.gotIt" />,
    }),
});
