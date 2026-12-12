import {
    AbstractApiTransport,
    type Transport as AbstractTransport,
} from '@trezor/transport-common';

import { BluetoothApi } from './api/BluetoothApi';
import { type BluetoothManager } from './api/bluetoothManager';

type NativeBluetoothTransportParams = ConstructorParameters<typeof AbstractTransport>[0] & {
    bluetoothManager: BluetoothManager;
};

export class NativeBluetoothTransport extends AbstractApiTransport {
    public name = 'NativeBluetoothTransport' as const;

    constructor(params: NativeBluetoothTransportParams) {
        const { logger, bluetoothManager, ...rest } = params;

        const api = new BluetoothApi(
            {
                logger:
                    process.env.EXPO_PUBLIC_IS_NATIVE_BLUETOOTH_LOGGER_ENABLED === 'true'
                        ? console
                        : logger,
            },
            bluetoothManager,
        );
        api.on('trezor-push-notification', event => {
            this.emit('trezor-push-notification', event);
        });
        api.on('battery-level', event => {
            this.emit('battery-level', event);
        });

        super({ api, ...rest });
    }
}
