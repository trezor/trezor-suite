import { type TrezorDevice, asDeviceKey } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';

import {
    type RequestedDevice,
    findRequestedDevices,
    getConnectDevice,
    isRequestedWalletOrUnknown,
} from './requestedDevice';

const standardA = mockSuiteDevice({
    key: asDeviceKey('standardA'),
    connected: true,
    id: 'device-a',
    path: '1',
    instance: 1,
    state: { staticSessionId: 'wallet-a@device-a:1' },
    useEmptyPassphrase: true,
});
const passphraseA = mockSuiteDevice({
    key: asDeviceKey('passphraseA'),
    connected: true,
    id: 'device-a',
    path: '1',
    instance: 2,
    state: { staticSessionId: 'passphrase-wallet-a@device-a:2' },
    useEmptyPassphrase: false,
});
const unauthorizedB = mockSuiteDevice({
    key: asDeviceKey('unauthorizedB'),
    connected: true,
    id: 'device-b',
    path: '2',
});
const unread = mockSuiteDevice({
    key: asDeviceKey('unread'),
    connected: true,
    type: 'unacquired',
    path: '3',
});
const all = [standardA, passphraseA, unauthorizedB, unread];

describe(findRequestedDevices.name, () => {
    it.each<[string, TrezorDevice[], RequestedDevice, string[]]>([
        [
            'a wallet by its id alone, whatever comes with it',
            all,
            {
                staticSessionId: 'wallet-a@device-a:5',
                path: '9',
                instance: 2,
                useEmptyPassphrase: false,
            },
            ['standardA'],
        ],
        [
            'a connected device when no device has the path any more',
            [unauthorizedB],
            { path: '9' },
            ['unauthorizedB'],
        ],
        [
            'no other wallet of the named device',
            [standardA],
            { staticSessionId: 'passphrase-wallet-a@device-a:2' },
            [],
        ],
        [
            'the named device before Suite has authorized its wallet',
            all,
            { staticSessionId: 'wallet-b@device-b:0' },
            ['unauthorizedB'],
        ],
        [
            'a device Suite has not read when no other matches',
            all,
            { staticSessionId: 'wallet-x@device-x:0' },
            ['unread'],
        ],
    ])('finds %s', (_, devices, requestedDevice, expectedKeys) => {
        const foundDevices = findRequestedDevices(devices, requestedDevice);

        expect(foundDevices.map(({ key }) => key)).toEqual(expectedKeys);
    });
});

it('does not let a call run on a device which turns out to be another one than named', () => {
    const requestedDevice: RequestedDevice = { staticSessionId: 'wallet-a@device-a:1' };

    expect(isRequestedWalletOrUnknown(unread, requestedDevice)).toBe(true);
    expect(isRequestedWalletOrUnknown(unauthorizedB, requestedDevice)).toBe(false);
    // Connect refuses a device which unlocks another wallet than the one it gets.
    expect(getConnectDevice(unauthorizedB, requestedDevice).state).toEqual(requestedDevice);
});
