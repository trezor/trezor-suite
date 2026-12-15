import { createNearbyDevices } from './nearbyDevices';
import { type BluetoothDevice, type DeviceConnectionStatus } from './types';

const PAIRING_MODE = [1, 0, 6, 0, 0, 0];

const setup = () => {
    const events: string[] = [];
    const published: number[][] = [];
    const subscriber: { onChange?: (devices: BluetoothDevice[]) => void } = {};
    const nearbyDevices = createNearbyDevices({
        onNearbyDevicesChange: devices => {
            const [device] = devices;
            if (device) published.push(device.manufacturerData);
            events.push(`nearby:${devices.map(({ connectionStatus }) => connectionStatus.type)}`);
            subscriber.onChange?.(devices);
        },
        onConnectionStatusChange: ({ connectionStatus }) => events.push(connectionStatus.type),
    });
    const advertise = (manufacturerData: number[]) =>
        nearbyDevices.recordAdvertisement({
            id: 'known',
            name: 'Trezor',
            manufacturerData,
            lastUpdatedTimestamp: Date.now(),
            connectionStatus: { type: 'disconnected' },
        } satisfies BluetoothDevice);
    const updateStatus = (connectionStatus: DeviceConnectionStatus) =>
        nearbyDevices.updateConnectionStatus({ deviceId: 'known', connectionStatus });

    return { nearbyDevices, events, published, subscriber, advertise, updateStatus };
};

describe(createNearbyDevices.name, () => {
    afterEach(() => {
        jest.useRealTimers();
    });

    describe('manufacturer data', () => {
        it('keeps pairing mode of a device whose advertisement lacks manufacturer data', () => {
            const { published, advertise } = setup();
            advertise(PAIRING_MODE);
            advertise([]);
            advertise([1]);
            expect(published).toEqual([PAIRING_MODE]);
        });

        it('publishes complete manufacturer data that follows a short one', () => {
            const { published, advertise } = setup();
            advertise([1]);
            advertise(PAIRING_MODE);
            expect(published).toEqual([[1], PAIRING_MODE]);
        });

        it('stops keeping pairing mode once the device lacks complete data for a while', () => {
            jest.useFakeTimers();
            const { published, advertise } = setup();
            advertise(PAIRING_MODE);
            jest.advanceTimersByTime(9_999);
            advertise([]);
            expect(published).toEqual([PAIRING_MODE]);
            jest.advanceTimersByTime(1);
            advertise([]);
            expect(published).toEqual([PAIRING_MODE, []]);
        });

        it('keeps a device that never advertises manufacturer data', () => {
            const { published, advertise } = setup();
            advertise([]);
            advertise([]);
            expect(published).toEqual([[]]);
        });
    });

    it('publishes a status with the devices first and skips one superseded in the meantime', () => {
        const { events, subscriber, advertise, updateStatus } = setup();
        advertise(PAIRING_MODE);
        events.length = 0;
        // Auto-connect reacts to the device becoming connectable before its status is published.
        subscriber.onChange = ([device]) => {
            if (device?.connectionStatus.type === 'disconnected') {
                updateStatus({ type: 'connecting' });
            }
        };
        updateStatus({ type: 'disconnected' });
        expect(events).toEqual(['nearby:disconnected', 'nearby:connecting', 'connecting']);
    });

    it('removes idle devices that stopped advertising, but not a connected one', () => {
        jest.useFakeTimers();
        const { nearbyDevices, events, advertise, updateStatus } = setup();
        advertise(PAIRING_MODE);
        updateStatus({ type: 'connected' });
        jest.advanceTimersByTime(3_000);
        nearbyDevices.removeStaleDevices(0);
        expect(events.at(-1)).toBe('connected');

        updateStatus({ type: 'disconnected' });
        jest.advanceTimersByTime(3_000);
        nearbyDevices.removeStaleDevices(0);
        expect(events.at(-1)).toBe('nearby:');
    });
});
