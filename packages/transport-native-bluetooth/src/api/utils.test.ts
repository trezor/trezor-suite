import { type Device } from 'react-native-ble-plx';

import { base64ToByteArray, isRelevantScannedDevice, toBluetoothDevice } from './utils';

describe(isRelevantScannedDevice.name, () => {
    test.each([
        [
            'Trezor device with a name',
            {
                id: 'b59b57fe-b677-487f-81b2-12f315b3f27e',
                serviceUUIDs: ['8c000001-a59b-4d58-a9ad-073df69fa1b1'],
                localName: 'Trezor Safe 7',
            },
            [],
            true,
        ],
        [
            'Trezor device without a name',
            {
                id: 'b59b57fe-b677-487f-81b2-12f315b3f27e',
                serviceUUIDs: ['8c000001-a59b-4d58-a9ad-073df69fa1b1'],
                localName: null,
            },
            [],
            false,
        ],
        [
            'known device with a name but no Trezor service UUID',
            {
                id: 'b59b57fe-b677-487f-81b2-12f315b3f27e',
                serviceUUIDs: ['0000180f-0000-1000-8000-00805f9b34fb'],
                localName: 'Some other device',
            },
            ['b59b57fe-b677-487f-81b2-12f315b3f27e'],
            false,
        ],
        [
            'known device with a name but no service UUIDs',
            {
                id: 'b59b57fe-b677-487f-81b2-12f315b3f27e',
                serviceUUIDs: null,
                localName: 'Some other device',
            },
            ['b59b57fe-b677-487f-81b2-12f315b3f27e'],
            false,
        ],
        [
            'known device without a name',
            { id: 'b59b57fe-b677-487f-81b2-12f315b3f27e', serviceUUIDs: null, localName: null },
            ['b59b57fe-b677-487f-81b2-12f315b3f27e'],
            true,
        ],
        [
            'unknown device without a name',
            { id: 'b59b57fe-b677-487f-81b2-12f315b3f27e', serviceUUIDs: null, localName: null },
            [],
            false,
        ],
    ])('%s', (_, device, knownDeviceIds, expectedResult) => {
        expect(isRelevantScannedDevice(device as Device, knownDeviceIds)).toBe(expectedResult);
    });
});

describe(base64ToByteArray.name, () => {
    test.each([
        ['', []],
        ['Zm9v', [102, 111, 111]],
        ['NDI=', [52, 50]],
    ])('%s converted correctly', (value, expectedResult) => {
        expect(base64ToByteArray(value)).toEqual(expectedResult);
    });
});

describe(toBluetoothDevice.name, () => {
    const MOCKED_NOW = new Date('2025-09-30T17:15:21.000Z').getTime();

    beforeAll(() => jest.spyOn(Date, 'now').mockReturnValue(MOCKED_NOW));
    afterAll(() => jest.restoreAllMocks());

    test.each([
        [
            'incomplete device',
            {
                id: 'b59b57fe-b677-487f-81b2-12f315b3f27e',
            },
            {
                id: 'b59b57fe-b677-487f-81b2-12f315b3f27e',
                name: 'Unknown',
                manufacturerData: [],
                lastUpdatedTimestamp: MOCKED_NOW,
                connectionStatus: { type: 'disconnected' },
            },
        ],
        [
            'complete device with name',
            {
                id: 'b59b57fe-b677-487f-81b2-12f315b3f27e',
                name: 'Trezor Safe 7',
                manufacturerData: 'KQ8BAAYAAAA=',
            },
            {
                id: 'b59b57fe-b677-487f-81b2-12f315b3f27e',
                name: 'Trezor Safe 7',
                manufacturerData: [1, 0, 6, 0, 0, 0],
                lastUpdatedTimestamp: MOCKED_NOW,
                connectionStatus: { type: 'disconnected' },
            },
        ],
        [
            'complete device with localName',
            {
                id: 'b59b57fe-b677-487f-81b2-12f315b3f27e',
                name: 'Trezor Safe 7 (21M)',
                localName: 'Trezor Safe 7',
                manufacturerData: 'KQ8BAAYAAAA=',
            },
            {
                id: 'b59b57fe-b677-487f-81b2-12f315b3f27e',
                name: 'Trezor Safe 7',
                manufacturerData: [1, 0, 6, 0, 0, 0],
                lastUpdatedTimestamp: MOCKED_NOW,
                connectionStatus: { type: 'disconnected' },
            },
        ],
    ])('%s mapped correctly', (_, device, expectedResult) => {
        expect(toBluetoothDevice(device as Device)).toEqual(expectedResult);
    });
});
