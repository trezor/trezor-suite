import { bluetoothActions } from '@suite-common/bluetooth';
import { type requestPrioritizedDeviceAccess } from '@suite-native/device-mutex';
import { type GetTrezorConnectDep } from '@trezor/connect';
import { type DispatchDep } from '@trezor/redux-utils';

export type UnpairBluetoothDeviceDeps = DispatchDep &
    GetTrezorConnectDep<'bleUnpair'> & {
        requestPrioritizedDeviceAccess: typeof requestPrioritizedDeviceAccess;
    };

export type UnpairBluetoothDevice = () => Promise<'unpaired' | 'cancelled' | 'failed'>;

export type UnpairBluetoothDeviceDep = { unpairBluetoothDevice: UnpairBluetoothDevice };

export const createUnpairBluetoothDevice =
    (deps: UnpairBluetoothDeviceDeps): UnpairBluetoothDevice =>
    async () => {
        const result = await deps.requestPrioritizedDeviceAccess(() =>
            deps.getTrezorConnect().bleUnpair({}),
        );
        if (!result.success) return 'failed';

        const response = result.payload;
        if (response.success || response.error.code === 'Device_Disconnected') {
            deps.dispatch(bluetoothActions.setIsDeviceOsUnpairingRequired(true));

            return 'unpaired';
        }

        switch (response.error.code) {
            case 'Failure_ActionCancelled':
            case 'Failure_PinCancelled':
            case 'Method_Interrupted':
            case 'Method_Cancel':
                return 'cancelled';
            default:
                return 'failed';
        }
    };

export const injectUnpairBluetoothDevice = (
    services: UnpairBluetoothDeviceDep,
): UnpairBluetoothDeviceDep => ({
    unpairBluetoothDevice: services.unpairBluetoothDevice,
});
