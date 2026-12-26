import { selectDevices, selectSelectedDevice } from '@suite-common/device';
import { type TrezorDevice } from '@suite-common/suite-types';
import {
    type ForgetDeviceThunkDeps,
    type ForgetDeviceThunkState,
    forgetDeviceThunk,
} from '@suite-common/wallet-core';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import * as storageActions from '#src/actions/suite/storageActions';
import { type DbDep } from '#src/storage/Db';

import { SUITE_FORGET_DEVICE } from './constants/suiteConstants';

export type ForgetDeviceThunkParams = {
    isOsUnpairingFinished?: boolean;
    skipToggleModalConnection?: boolean;
    skipDisconnect?: boolean;
    deviceId?: TrezorDevice['id'];
};

type SuiteForgetDeviceThunkState = ForgetDeviceThunkState &
    storageActions.ForgetDeviceThunkState &
    storageActions.SavePersistentDeviceDataThunkState;

type SuiteForgetDeviceThunkDeps = ForgetDeviceThunkDeps & WithServices<DbDep>;

export const suiteForgetDeviceThunk = createThunk<
    void,
    ForgetDeviceThunkParams | undefined,
    { state: SuiteForgetDeviceThunkState; extra: SuiteForgetDeviceThunkDeps }
>(
    SUITE_FORGET_DEVICE,
    async (
        { skipToggleModalConnection, isOsUnpairingFinished, skipDisconnect, deviceId } = {},
        { dispatch, getState },
    ) => {
        const devices = selectDevices(getState());

        const device = deviceId
            ? devices.find(candidateDevice => candidateDevice.id === deviceId)
            : selectSelectedDevice(getState());

        await dispatch(
            forgetDeviceThunk({
                deviceId: deviceId ?? device?.id,
                skipToggleModalConnection,
                isOsUnpairingFinished,
                skipDisconnect,
            }),
        ).unwrap();

        await dispatch(storageActions.savePersistentDeviceDataThunk());
        if (device?.state) {
            await dispatch(storageActions.forgetDeviceThunk(device));
        }
    },
);
