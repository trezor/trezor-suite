import { useEffect, useEffectEvent } from 'react';

import { useTranslate } from '@suite-native/intl';
import { useToast } from '@suite-native/toasts';
import { useServices } from '@trezor/dependency-injection';

import { injectBluetoothService } from '../createBluetoothService';
import { useBluetoothAlerts } from './useBluetoothAlerts';

export const useBluetoothAdapter = () => {
    const { bluetoothService } = useServices(injectBluetoothService);
    const { showPairingFailedAlert } = useBluetoothAlerts();
    const { showToast } = useToast();
    const { translate } = useTranslate();

    const onConnection = useEffectEvent((status: 'pairing-canceled' | 'pairing-error') => {
        if (status === 'pairing-canceled') {
            showToast({
                message: translate('bluetooth.toasts.pairingCanceled'),
                intent: 'neutral',
            });
        } else {
            showPairingFailedAlert();
        }
    });

    useEffect(() => bluetoothService.start(status => onConnection(status)), [bluetoothService]);
};
