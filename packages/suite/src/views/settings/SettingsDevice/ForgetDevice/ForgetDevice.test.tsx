import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { type DesktopAnalyticsDep } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import {
    type BluetoothDep,
    createBluetoothCompositionRoot,
    forgetBluetoothDeviceThunk,
    prepareDesktopBluetoothReducer,
} from '@suite/bluetooth';
import { prepareDesktopDeviceReducer, selectIsConnectionModalOpen } from '@suite/device';
import { messages } from '@suite/intl';
import { type SuiteRouterHistoryDep } from '@suite/router';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import { type ForgetBluetoothDeviceDep } from '@suite-common/bluetooth';
import { type OpenModalDep, type TrezorDevice } from '@suite-common/suite-types';
import {
    defaultDevicePersistentData,
    mockOpenModal,
    mockSuiteDevice,
} from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot, testMocks } from '@suite-common/test-utils';
import { createDeviceThp } from '@suite-common/thp/mocks';
import { wipeDeviceThunk } from '@suite-common/wallet-core';
import TrezorConnect, { DEVICE, DEVICE_EVENT } from '@trezor/connect';
import { mock } from '@trezor/dependency-injection';
import { type WithServices } from '@trezor/redux-utils';

import { WipedBleDeviceNeedsManualOsRemovalModalManager } from '#src/components/suite/bluetooth/WipedBleDeviceNeedsManualOsRemovalModalManager';
import { type Db, type DbDep } from '#src/storage/Db';
import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { ForgetDevice } from './ForgetDevice';
import { mockExtraDependenciesForReducers } from '../../../../../mocks/mockExtraDependenciesForReducers';
import { type MockSuiteState, mockInitialAppState } from '../../../../../mocks/mockInitialAppState';

// Suite cannot remove the pairing from macOS and Linux, so it asks the user to do it.
jest.mock('@trezor/transport-bluetooth', () => ({
    ...jest.requireActual('@trezor/transport-bluetooth'),
    bluetoothIpc: {
        disconnectDevice: () => Promise.resolve({ success: true }),
        forgetDevice: () =>
            Promise.resolve({ success: false, error: { message: 'not implemented' } }),
    },
}));

type ForgetDeviceTestDeps = WithServices<
    DesktopAnalyticsDep & BluetoothDep & DbDep & SuiteRouterHistoryDep
> & {
    actions: OpenModalDep;
    thunks: ForgetBluetoothDeviceDep;
};

const deviceReducer = prepareDesktopDeviceReducer(mockExtraDependenciesForReducers);
const bluetoothReducer = prepareDesktopBluetoothReducer(mockExtraDependenciesForReducers);

const DEVICE_ID = 'device-id';

// Paired over Bluetooth in the past, but no longer among the known Bluetooth devices.
const createPairedDevice = (device: Partial<TrezorDevice>) =>
    mockSuiteDevice({ id: DEVICE_ID, thp: createDeviceThp(), ...device });

const setup = (device: TrezorDevice) => {
    const preloadedState: MockSuiteState = {
        ...mockInitialAppState,
        device: { ...mockInitialAppState.device, devices: [device], selectedDevice: device },
        persistentDeviceData: {
            devices: [
                {
                    ...defaultDevicePersistentData,
                    device_id: DEVICE_ID,
                    descriptors: [{ apiType: 'bluetooth', id: 'bluetooth-id' }, { apiType: 'usb' }],
                    lastConnectedVia: 'usb',
                },
            ],
        },
    };
    const { services } = createTestCompositionRoot<ForgetDeviceTestDeps, MockSuiteState>({
        reducer: (state = preloadedState, action) => ({
            ...state,
            device: deviceReducer(state.device, action),
            bluetooth: bluetoothReducer(state.bluetooth, action),
        }),
        preloadedState,
        extra: {
            actions: { openModal: mockOpenModal() },
            thunks: { forgetBluetoothDevice: forgetBluetoothDeviceThunk },
        },
        services: ({ dispatch, getState }) => ({
            analytics: mockDesktopAnalytics(),
            bluetooth: createBluetoothCompositionRoot({
                dispatch,
                getState,
                getTrezorConnect: () => TrezorConnect,
                desktopApi: { openSystemSettings: mock() },
            }),
            db: { isAccessible: () => false } as Db,
            suiteRouterHistory: mockSuiteRouterHistory(),
        }),
    });

    renderWithProviders(
        services,
        <>
            <ForgetDevice />
            <WipedBleDeviceNeedsManualOsRemovalModalManager />
        </>,
    );

    return { store: services.store, user: userEvent.setup() };
};

type User = ReturnType<typeof userEvent.setup>;

const confirmForgetting = async (user: User) => {
    await user.click(screen.getByTestId('@settings/device/forget-button'));
    await user.click(screen.getByTestId('@settings/device/forget-button-confirm'));
};

const closeUnpairModal = async (user: User) => {
    const label = messages.TR_DONE_REMOVING_TREZOR_FROM_SETTINGS.defaultMessage;
    await user.click(await screen.findByRole('button', { name: label }));
    expect(screen.queryByRole('button', { name: label })).toBeNull();
};

describe('Closing the modal that asks to remove Trezor from the system Bluetooth settings', () => {
    it('ends the flow after forgetting a disconnected device', async () => {
        const { store, user } = setup(createPairedDevice({ connected: false }));

        await confirmForgetting(user);
        await closeUnpairModal(user);

        expect(selectIsConnectionModalOpen(store.getState())).toBe(false);
    });

    it('ends the flow after forgetting a device connected by cable', async () => {
        const device = createPairedDevice({ connected: true });
        const { store, user } = setup(device);

        await confirmForgetting(user);
        act(() =>
            testMocks
                .getTrezorConnectMock()
                .emitTestEvent(DEVICE_EVENT, { type: DEVICE.DISCONNECT, payload: device }),
        );
        await closeUnpairModal(user);

        expect(selectIsConnectionModalOpen(store.getState())).toBe(false);
    });

    it('asks to connect the device again after a wipe', async () => {
        const { store, user } = setup(createPairedDevice({ connected: true }));

        await act(() => store.dispatch(wipeDeviceThunk()));
        await closeUnpairModal(user);

        expect(selectIsConnectionModalOpen(store.getState())).toBe(true);
    });
});
