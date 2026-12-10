import { deviceActions } from '@suite-common/device';
import { mockConnectDevice } from '@suite-common/suite-types/mocks';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';

import { selectIsDeviceLocked } from './deviceSelectors';
import {
    type DesktopDeviceState,
    initialState,
    lockDevice,
    prepareDesktopDeviceReducer,
    setConnectionModal,
    setConnectionMode,
    toggleConnectionModal,
} from './deviceSlice';

const deviceReducer = prepareDesktopDeviceReducer({
    actionTypes: {
        setDeviceMetadata: mockActionType('setDeviceMetadata'),
        setDeviceMetadataPasswords: mockActionType('setDeviceMetadataPasswords'),
        storageLoad: mockActionType('storageLoad'),
    },
    reducers: {
        setDeviceMetadataPasswordsReducer: mockReducer(),
        setDeviceMetadataReducer: mockReducer(),
        storageLoadDevices: mockReducer(),
    },
});

const openInBluetoothMode = (): DesktopDeviceState => {
    const state = deviceReducer(initialState, setConnectionMode('bluetooth'));

    return deviceReducer(state, setConnectionModal(true));
};

describe('deviceSlice connection modal', () => {
    it('keeps the bluetooth mode when the modal opens', () => {
        const state = openInBluetoothMode();

        expect(state.isConnectionModalOpen).toBe(true);
        expect(state.defaultConnectionMode).toBe('bluetooth');
    });

    it('keeps the bluetooth mode when the modal is toggled open', () => {
        const state = deviceReducer(
            deviceReducer(initialState, toggleConnectionModal()),
            setConnectionMode('bluetooth'),
        );

        expect(state.isConnectionModalOpen).toBe(true);
        expect(state.defaultConnectionMode).toBe('bluetooth');
    });

    it.each([
        ['setConnectionModal(false)', setConnectionModal(false)],
        ['toggleConnectionModal()', toggleConnectionModal()],
        [
            'connectDevice',
            deviceActions.connectDevice({ device: mockConnectDevice({ path: '1' }) }),
        ],
        [
            'connectUnacquiredDevice',
            deviceActions.connectUnacquiredDevice({
                device: mockConnectDevice({ path: '1', type: 'unacquired' }),
            }),
        ],
    ])('resets the connection mode to cable when closed by %s', (_, action) => {
        const state = deviceReducer(openInBluetoothMode(), action);

        expect(state.isConnectionModalOpen).toBe(false);
        expect(state.defaultConnectionMode).toBe('cable');
    });
});

describe('deviceSlice device lock', () => {
    it('counts the locks of the device', () => {
        const locked = deviceReducer(
            deviceReducer(initialState, lockDevice(true)),
            lockDevice(true),
        );
        expect(locked.lockCount).toBe(2);
        expect(selectIsDeviceLocked({ device: locked })).toBe(true);

        const unlocked = deviceReducer(deviceReducer(locked, lockDevice(false)), lockDevice(false));
        expect(unlocked.lockCount).toBe(0);
        expect(selectIsDeviceLocked({ device: unlocked })).toBe(false);
    });

    it('does not count below 0', () => {
        expect(deviceReducer(initialState, lockDevice(false)).lockCount).toBe(0);
    });
});
