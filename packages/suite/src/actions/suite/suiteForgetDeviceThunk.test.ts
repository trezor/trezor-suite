import { initialDesktopBluetoothState } from '@suite/bluetooth';
import { initialMetadataState } from '@suite/metadata';
import { mockForgetBluetoothDevice } from '@suite-common/bluetooth/mocks';
import { deviceActions, deviceInitialState } from '@suite-common/device';
import { persistentDeviceDataInitialState } from '@suite-common/persistent-device-data';
import { type TrezorDevice } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type ForgetDeviceThunkDeps, type ForgetDeviceThunkState } from '@suite-common/wallet-core';
import { type WithServices } from '@trezor/redux-utils';

import { type Db, type DbDep } from '#src/storage/Db';

import { type ForgetDeviceThunkState as StorageForgetDeviceThunkState } from './storageActions';
import { suiteForgetDeviceThunk } from './suiteForgetDeviceThunk';

type Deps = ForgetDeviceThunkDeps & WithServices<DbDep>;
type State = ForgetDeviceThunkState & StorageForgetDeviceThunkState;

const deviceA = mockSuiteDevice({ path: 'A' }, { device_id: 'A' });
const deviceB = mockSuiteDevice({ path: 'B' }, { device_id: 'B' });

const getForgottenDevices = async (devices: TrezorDevice[], deviceId?: string) => {
    const preloadedState: State = {
        bluetooth: initialDesktopBluetoothState,
        device: { ...deviceInitialState, devices, selectedDevice: deviceB },
        metadata: initialMetadataState,
        persistentDeviceData: persistentDeviceDataInitialState,
        wallet: { accounts: [] },
    };
    const { store } = createTestCompositionRoot<Deps, State>({
        extra: { thunks: { forgetBluetoothDevice: mockForgetBluetoothDevice() } },
        services: () => ({ db: { isAccessible: () => false } as Db }),
        reducer: (state = preloadedState) => state,
        preloadedState,
    }).services;
    await store.dispatch(suiteForgetDeviceThunk({ deviceId }));

    return store
        .getActions()
        .filter(deviceActions.forgetDevice.match)
        .map(({ payload }) => payload.device.id);
};

describe('suiteForgetDeviceThunk', () => {
    it('forgets the selected device when no device is given', async () => {
        expect(await getForgottenDevices([deviceA, deviceB])).toEqual(['B']);
    });

    it('forgets the given device, not the selected one', async () => {
        expect(await getForgottenDevices([deviceA, deviceB], 'A')).toEqual(['A']);
    });

    it('does not forget the selected device in place of a given one that is gone', async () => {
        expect(await getForgottenDevices([deviceB], 'A')).toEqual([]);
    });
});
