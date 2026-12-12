import { useEffect, useEffectEvent } from 'react';

import { useServices } from '@trezor/dependency-injection';

import { injectBluetoothService } from '../createBluetoothService';
import { useBluetoothAlerts } from './useBluetoothAlerts';

export const useBluetoothPairing = () => {
    const { bluetoothService } = useServices(injectBluetoothService);
    const { showPairingStatus } = useBluetoothAlerts();
    const onStatus = useEffectEvent(showPairingStatus);

    useEffect(() => bluetoothService.startPairing(status => onStatus(status)), [bluetoothService]);

    return bluetoothService.connect;
};
