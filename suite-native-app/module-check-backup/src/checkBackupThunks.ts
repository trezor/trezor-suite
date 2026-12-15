import {
    type DeviceRootState,
    selectDeviceByKey,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { requestPrioritizedDeviceAccess } from '@suite-native/device-mutex';
import TrezorConnect, { type PROTO, type Response } from '@trezor/connect';
import { createThunk } from '@trezor/redux-utils';

const CHECK_BACKUP_MODULE_PREFIX = 'checkBackup';

type CheckBackupThunkState = DeviceRootState;

export const checkBackupThunk = createThunk<
    Response<PROTO.Success>,
    void,
    { state: CheckBackupThunkState }
>(`${CHECK_BACKUP_MODULE_PREFIX}/checkDeviceBackup`, async (_, { getState }) => {
    // Each retry checks the currently selected device, which may have reconnected.
    const device = selectDeviceByKey(getState(), selectSelectedDeviceKey(getState()));

    if (!device?.features) throw new Error('Device is not ready for check backup.');

    const mutexResponse = await requestPrioritizedDeviceAccess(() =>
        TrezorConnect.recoveryDevice({
            type: 'DryRun',
            device: {
                path: device.path,
            },
        }),
    );

    if (!mutexResponse.success) throw new Error(mutexResponse.error);

    const connectResponse = mutexResponse.payload;

    if (!connectResponse.success) {
        // TODO: failure analytics (https://github.com/trezor/trezor-suite/issues/19846)
    } else {
        // TODO: success analytics (https://github.com/trezor/trezor-suite/issues/19846)
    }

    return connectResponse;
});
