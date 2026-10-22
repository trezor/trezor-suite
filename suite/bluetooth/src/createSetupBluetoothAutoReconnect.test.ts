import { type FirmwareUpdateState } from '@suite-common/firmware';
import { type TrezorDevice } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import TrezorConnect from '@trezor/connect';
import { bluetoothIpc } from '@trezor/transport-bluetooth';

import { type DesktopBluetoothDevice } from './DesktopBluetoothDevice';
import { createSetupBluetoothAutoReconnect } from './createSetupBluetoothAutoReconnect';

// Only the transport is replaced; the rest of the module (e.g. the `DEVICE` action types the
// reducers import) has to stay intact.
jest.mock('@trezor/connect', () => {
    const actual = jest.requireActual('@trezor/connect');

    return {
        __esModule: true,
        ...actual,
        default: { ...actual.default, on: jest.fn(), off: jest.fn() },
    };
});

jest.mock('@trezor/transport-bluetooth', () => ({
    bluetoothIpc: {
        on: jest.fn(),
    },
}));

const WAIT_FOR_DEVICE_MS = 3000;

const knownDevice = {
    id: 'known-device',
    deviceId: 'known-device',
} as DesktopBluetoothDevice;

const deviceWithApiType = (apiType: string): TrezorDevice => {
    const device = mockSuiteDevice();

    return {
        ...device,
        connected: true,
        descriptor: { ...device.descriptor, apiType },
    } as TrezorDevice;
};

type SetupDeps = Parameters<typeof createSetupBluetoothAutoReconnect>[0];

const setup = ({ devices = [] as TrezorDevice[] } = {}) => {
    const backgroundScan = { start: jest.fn(), stop: jest.fn(), restartIfNeeded: jest.fn() };
    const deps: SetupDeps = {
        getKnownDevices: () => [knownDevice],
        getConnectingDeviceIds: () => [],
        getAdapterStatus: () => 'enabled',
        getAutoConnectPolicy: () => ({}),
        getTrezorDevices: () => devices,
        getFirmware: () => ({ status: 'initial' }) as FirmwareUpdateState,
        backgroundScan,
        connectDevice: jest.fn(),
    };

    return { deps, backgroundScan, start: createSetupBluetoothAutoReconnect(deps) };
};

describe('createSetupBluetoothAutoReconnect', () => {
    beforeEach(() => {
        jest.mocked(TrezorConnect.on).mockReset();
        jest.mocked(TrezorConnect.off).mockReset();
        jest.mocked(bluetoothIpc.on).mockReset();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('waits for a device and then starts the background scan', async () => {
        jest.useFakeTimers();
        const { start, backgroundScan } = setup();

        const started = start();

        expect(TrezorConnect.on).toHaveBeenCalledWith('device-connect', expect.any(Function));
        expect(backgroundScan.start).not.toHaveBeenCalled();

        await jest.advanceTimersByTimeAsync(WAIT_FOR_DEVICE_MS);
        await started;

        expect(backgroundScan.start).toHaveBeenCalledTimes(1);
        expect(bluetoothIpc.on).toHaveBeenCalledWith('device-update', expect.any(Function));
    });

    it('starts right away when a USB device is already connected', async () => {
        const { start, backgroundScan } = setup({ devices: [deviceWithApiType('usb')] });

        await start();

        // That device's `device-connect` fired before the helper started, so waiting for the event
        // would always run in full after the UI is up.
        expect(TrezorConnect.on).not.toHaveBeenCalled();
        expect(backgroundScan.start).toHaveBeenCalledTimes(1);
    });

    it('still waits when the connected device is not a USB one', async () => {
        jest.useFakeTimers();
        const { start, backgroundScan } = setup({ devices: [deviceWithApiType('bluetooth')] });

        const started = start();

        await jest.advanceTimersByTimeAsync(WAIT_FOR_DEVICE_MS - 1);
        expect(backgroundScan.start).not.toHaveBeenCalled();

        await jest.advanceTimersByTimeAsync(1);
        await started;

        expect(backgroundScan.start).toHaveBeenCalledTimes(1);
    });
});
