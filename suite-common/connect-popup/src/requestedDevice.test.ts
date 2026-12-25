import { PORTFOLIO_TRACKER_DEVICE_STATE, portfolioTrackerDevice } from '@suite-common/device';
import { type TrezorDevice, asDeviceKey } from '@suite-common/suite-types';
import { mockDeviceFeatures, mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { type StaticSessionId } from '@trezor/device-utils';

import {
    type RequestedDevice,
    canRequestedDeviceTurnUp,
    findRequestedDevice,
    findRequestedDevices,
    getConnectDevice,
    isDeviceRequested,
    isRequestedWalletOrUnknown,
    parseRequestedDevice,
} from './requestedDevice';

type MockDeviceParams = NonNullable<Parameters<typeof mockSuiteDevice>[0]>;

type FindCase = [string, TrezorDevice[], RequestedDevice, string[]];

const mockDevice = (key: string, device: MockDeviceParams) =>
    mockSuiteDevice({ key: asDeviceKey(key), connected: true, ...device });

const disconnect = (device: TrezorDevice): TrezorDevice => ({ ...device, connected: false });

const findKeys = (devices: TrezorDevice[], requestedDevice: RequestedDevice) =>
    findRequestedDevices(devices, requestedDevice).map(({ key }) => key);

const WALLET_A: StaticSessionId = 'wallet-a@device-a:1';
const WALLET_A_INSTANCE_5: StaticSessionId = 'wallet-a@device-a:5';
const PASSPHRASE_WALLET_A: StaticSessionId = 'passphrase-wallet-a@device-a:2';
const WALLET_B: StaticSessionId = 'wallet-b@device-b:0';
const WALLET_X: StaticSessionId = 'wallet-x@device-x:0';
const RECOVERED_WALLET_A: StaticSessionId = 'wallet-a@device-a-wiped:1';

const standardAParams: MockDeviceParams = {
    id: 'device-a',
    path: '1',
    instance: 1,
    state: { staticSessionId: WALLET_A },
    useEmptyPassphrase: true,
};
const standardA = mockDevice('standardA', standardAParams);
const passphraseAParams: MockDeviceParams = {
    id: 'device-a',
    path: '1',
    instance: 2,
    state: { staticSessionId: PASSPHRASE_WALLET_A },
    useEmptyPassphrase: false,
};
const passphraseA = mockDevice('passphraseA', passphraseAParams);
// Wiped and recovered with the same seed: Suite keeps the wallet under the id it was authorized with.
const recoveredA = mockDevice('standardA', { ...standardAParams, id: 'device-a-wiped' });
const unauthorizedB = mockDevice('unauthorizedB', {
    id: 'device-b',
    path: '2',
    features: mockDeviceFeatures({ passphrase_protection: true }),
});
const unprotectedB = mockDevice('unprotectedB', {
    id: 'device-b',
    path: '2',
    features: mockDeviceFeatures({ passphrase_protection: false }),
});
const unacquired = mockDevice('unacquired', { type: 'unacquired', path: '3' });
const unreadable = mockDevice('unreadable', { type: 'unreadable', path: '4' });
const tracker: TrezorDevice = { ...portfolioTrackerDevice, connected: true };
const all = [standardA, passphraseA, unauthorizedB, unacquired];

describe('parseRequestedDevice and isDeviceRequested', () => {
    it.each<[string, unknown]>([
        ['no payload', undefined],
        ['no device', { coin: 'btc' }],
        ['a null device', { device: null }],
        ['null fields', { device: { state: null, path: null, instance: null } }],
        ['the empty path of a remembered device', { device: { path: '' } }],
        ['a state without a staticSessionId', { device: { state: { sessionId: 'session-id' } } }],
    ])('name no wallet for %s', (_, payload) => {
        expect(parseRequestedDevice(payload)).toBeUndefined();
        expect(isDeviceRequested(payload)).toBe(false);
    });

    it.each<[string, unknown]>([
        ['a device which is not an object', 'device-a'],
        ['a device array', []],
        ['a state string of another format', { state: 'wallet-a@device-a' }],
        ['a state which is neither a string nor an object', { state: 1 }],
        ['a staticSessionId of another format', { state: { staticSessionId: 'device-a' } }],
        ['a path which is not a string', { path: 1 }],
        ['a negative instance', { instance: -1 }],
        ['a fractional instance', { instance: 1.5 }],
        ['an instance string', { instance: '1' }],
        ['a useEmptyPassphrase which is not a boolean', { useEmptyPassphrase: 'true' }],
        ['an invalid field next to valid ones', { path: '1', instance: -1 }],
    ])('reject %s, which still counts as a named wallet', (_, device) => {
        expect(parseRequestedDevice({ device })).toBeNull();
        expect(isDeviceRequested({ device })).toBe(true);
    });

    it.each<[string, unknown, RequestedDevice]>([
        [
            'a staticSessionId string',
            { state: WALLET_A, label: 'My Trezor' },
            { staticSessionId: WALLET_A },
        ],
        [
            'the staticSessionId of a state object',
            { state: { staticSessionId: WALLET_A, sessionId: 'session-id' } },
            { staticSessionId: WALLET_A },
        ],
        [
            'path, instance and passphrase mode',
            { path: '1', instance: 0, useEmptyPassphrase: false, label: 'My Trezor' },
            { path: '1', instance: 0, useEmptyPassphrase: false },
        ],
        [
            'a passphrase mode alone',
            { useEmptyPassphrase: true, label: 'My Trezor' },
            { useEmptyPassphrase: true },
        ],
    ])('read %s and drop the other fields', (_, device, expected) => {
        expect(parseRequestedDevice({ device })).toEqual(expected);
        expect(isDeviceRequested({ device })).toBe(true);
    });
});

describe('findRequestedDevices', () => {
    describe('a wallet Suite has authorized', () => {
        it.each<FindCase>([
            ['matches by staticSessionId', all, { staticSessionId: WALLET_A }, ['standardA']],
            [
                'matches by staticSessionId in any instance, ignoring path and instance',
                all,
                { staticSessionId: WALLET_A_INSTANCE_5, path: '9', instance: 2 },
                ['standardA'],
            ],
            [
                'matches by staticSessionId when disconnected',
                [disconnect(standardA)],
                { staticSessionId: WALLET_A },
                ['standardA'],
            ],
            ['needs a connection to match by path', [disconnect(standardA)], { path: '1' }, []],
            ['matches by path and instance', all, { path: '1', instance: 2 }, ['passphraseA']],
            [
                'takes no instance as instance 0',
                [{ ...standardA, instance: undefined }],
                { instance: 0 },
                ['standardA'],
            ],
            [
                'matches by the id from before its device was wiped and recovered',
                [recoveredA],
                { staticSessionId: WALLET_A },
                ['standardA'],
            ],
            [
                'matches by the new id of its wiped and recovered device',
                [recoveredA, passphraseA],
                { staticSessionId: RECOVERED_WALLET_A },
                ['standardA'],
            ],
            [
                'matches by the new id only the wallet authorized with it, when there is one',
                [
                    recoveredA,
                    mockDevice('authorizedAgain', {
                        ...standardAParams,
                        id: 'device-a-wiped',
                        state: { staticSessionId: RECOVERED_WALLET_A },
                    }),
                ],
                { staticSessionId: RECOVERED_WALLET_A },
                ['authorizedAgain'],
            ],
            [
                'does not match the same wallet on another device',
                [standardA],
                { staticSessionId: RECOVERED_WALLET_A },
                [],
            ],
            [
                'does not match another wallet of a wiped and recovered device',
                [mockDevice('passphraseA', { ...passphraseAParams, id: 'device-a-wiped' })],
                { staticSessionId: RECOVERED_WALLET_A },
                [],
            ],
            [
                'does not match in another passphrase mode',
                [standardA],
                { staticSessionId: WALLET_A, useEmptyPassphrase: false },
                [],
            ],
        ])('%s', (_, devices, requestedDevice, expectedKeys) => {
            expect(findKeys(devices, requestedDevice)).toEqual(expectedKeys);
        });
    });

    describe('a connected device Suite has not authorized', () => {
        it.each<FindCase>([
            [
                'matches by the device id of a staticSessionId, whatever path comes with it',
                all,
                { staticSessionId: WALLET_B, path: '9' },
                ['unauthorizedB'],
            ],
            ['does not match another device', [unauthorizedB], { staticSessionId: WALLET_X }, []],
            [
                'excludes a device Suite has authorized as another wallet',
                [standardA],
                { staticSessionId: PASSPHRASE_WALLET_A },
                [],
            ],
            [
                'matches by path, whatever instance comes with it',
                [unauthorizedB],
                { path: '2', instance: 3 },
                ['unauthorizedB'],
            ],
            ['does not match another path', [unauthorizedB], { path: '9' }, []],
            [
                'does not match when disconnected',
                [disconnect(unauthorizedB)],
                { staticSessionId: WALLET_B },
                [],
            ],
            [
                'matches a standard wallet with passphrase protection',
                [unauthorizedB],
                { staticSessionId: WALLET_B, useEmptyPassphrase: true },
                ['unauthorizedB'],
            ],
            [
                'matches a passphrase wallet with passphrase protection',
                [unauthorizedB],
                { staticSessionId: WALLET_B, useEmptyPassphrase: false },
                ['unauthorizedB'],
            ],
            [
                'matches a standard wallet without passphrase protection',
                [unprotectedB],
                { staticSessionId: WALLET_B, useEmptyPassphrase: true },
                ['unprotectedB'],
            ],
            [
                'does not match a passphrase wallet without passphrase protection',
                [unprotectedB],
                { staticSessionId: WALLET_B, useEmptyPassphrase: false },
                [],
            ],
            [
                'does not match another passphrase mode than Suite has set',
                [{ ...unauthorizedB, useEmptyPassphrase: true }],
                { staticSessionId: WALLET_B, useEmptyPassphrase: false },
                [],
            ],
        ])('%s', (_, devices, requestedDevice, expectedKeys) => {
            expect(findKeys(devices, requestedDevice)).toEqual(expectedKeys);
        });
    });

    describe('a connected device Suite has not read', () => {
        it.each<FindCase>([
            ['matches by path', [unacquired], { path: '3' }, ['unacquired']],
            ['does not match another path', [unacquired], { path: '9' }, []],
            [
                'matches any staticSessionId, whatever path and passphrase mode come with it',
                [unacquired, unreadable],
                { staticSessionId: WALLET_B, path: '9', useEmptyPassphrase: false },
                ['unacquired', 'unreadable'],
            ],
            ['does not match when disconnected', [disconnect(unacquired)], { path: '3' }, []],
        ])('%s', (_, devices, requestedDevice, expectedKeys) => {
            expect(findKeys(devices, requestedDevice)).toEqual(expectedKeys);
        });
    });

    it.each<FindCase>([
        ['every match of a tier', all, { path: '1' }, ['standardA', 'passphraseA']],
        ['wallets Suite has authorized first', all, { useEmptyPassphrase: true }, ['standardA']],
        [
            'devices Suite has not authorized only when no authorized wallet matches',
            [passphraseA, unauthorizedB, unacquired],
            { useEmptyPassphrase: true },
            ['unauthorizedB'],
        ],
        [
            'devices Suite has not read only when no other device matches',
            [passphraseA, unacquired],
            { useEmptyPassphrase: true },
            ['unacquired'],
        ],
        [
            'no portfolio tracker',
            [tracker],
            { staticSessionId: PORTFOLIO_TRACKER_DEVICE_STATE },
            [],
        ],
    ])('returns %s', (_, devices, requestedDevice, expectedKeys) => {
        expect(findKeys(devices, requestedDevice)).toEqual(expectedKeys);
    });
});

describe('findRequestedDevice', () => {
    it.each<[string, RequestedDevice, TrezorDevice | undefined]>([
        ['the only match', { staticSessionId: WALLET_A }, standardA],
        ['undefined for several matches', { path: '1' }, undefined],
        ['undefined for no match', { path: '9' }, undefined],
    ])('returns %s', (_, requestedDevice, expectedDevice) => {
        expect(findRequestedDevice(all, requestedDevice)).toBe(expectedDevice);
    });
});

describe('canRequestedDeviceTurnUp', () => {
    it.each<[string, boolean, TrezorDevice[]]>([
        ['no device is connected', true, [disconnect(unauthorizedB)]],
        ['Suite has not read a connected device', true, [unauthorizedB, unacquired]],
        ['only another device is connected', true, [standardA]],
        ['its device is connected', false, [unauthorizedB]],
    ])('for a staticSessionId, when %s, returns %p', (_, expected, devices) => {
        expect(canRequestedDeviceTurnUp(devices, { staticSessionId: WALLET_B })).toBe(expected);
    });

    it.each<[string, boolean, TrezorDevice[]]>([
        ['no device is connected', true, [disconnect(standardA)]],
        ['only the portfolio tracker is connected', true, [tracker]],
        ['Suite has not read a connected device', true, [standardA, unacquired]],
        ['a device Suite has read is connected', false, [unauthorizedB]],
    ])('without a staticSessionId, when %s, returns %p', (_, expected, devices) => {
        expect(canRequestedDeviceTurnUp(devices, { path: '9' })).toBe(expected);
    });
});

describe('isRequestedWalletOrUnknown', () => {
    it.each<[string, boolean, RequestedDevice | null | undefined]>([
        ['no wallet is named', true, undefined],
        ['the named wallet is invalid', true, null],
        ['it is named', true, { staticSessionId: WALLET_A, useEmptyPassphrase: true }],
        ['it is named in another instance', true, { staticSessionId: WALLET_A_INSTANCE_5 }],
        ['only path and instance are named', true, { path: '9', instance: 9 }],
        ['another wallet is named', false, { staticSessionId: PASSPHRASE_WALLET_A }],
        ['another passphrase mode is named', false, { useEmptyPassphrase: false }],
    ])('for an authorized wallet, when %s, returns %p', (_, expected, requestedDevice) => {
        expect(isRequestedWalletOrUnknown(standardA, requestedDevice)).toBe(expected);
    });

    it('accepts the new id of a wiped and recovered device, only for the same wallet', () => {
        expect(
            isRequestedWalletOrUnknown(recoveredA, { staticSessionId: RECOVERED_WALLET_A }),
        ).toBe(true);
        expect(
            isRequestedWalletOrUnknown(recoveredA, {
                staticSessionId: 'passphrase-wallet-a@device-a-wiped:2',
            }),
        ).toBe(false);
    });

    it('accepts any named wallet on a device Suite has not authorized', () => {
        expect(isRequestedWalletOrUnknown(unauthorizedB, { staticSessionId: WALLET_A })).toBe(true);
    });
});

describe('getConnectDevice', () => {
    it.each<[string, TrezorDevice, RequestedDevice | null | undefined, unknown]>([
        [
            'an authorized wallet as Suite has it',
            standardA,
            { staticSessionId: WALLET_B, useEmptyPassphrase: false },
            {
                path: '1',
                instance: 1,
                state: { staticSessionId: WALLET_A },
                useEmptyPassphrase: true,
            },
        ],
        ['a device as Suite has it for no named wallet', unauthorizedB, undefined, { path: '2' }],
        ['a device as Suite has it for an invalid param', unauthorizedB, null, { path: '2' }],
        [
            'the named wallet on a device Suite has not authorized, with its own path and instance',
            unauthorizedB,
            { staticSessionId: WALLET_B, path: '9', instance: 3, useEmptyPassphrase: false },
            { path: '2', state: { staticSessionId: WALLET_B }, useEmptyPassphrase: false },
        ],
        [
            'the named passphrase mode and no state when no staticSessionId is named',
            unauthorizedB,
            { path: '2', useEmptyPassphrase: false },
            { path: '2', useEmptyPassphrase: false },
        ],
        [
            'no state for the staticSessionId of another device',
            unauthorizedB,
            { staticSessionId: WALLET_X },
            { path: '2' },
        ],
        [
            'the passphrase mode Suite has set over the named one',
            { ...unauthorizedB, useEmptyPassphrase: true },
            { staticSessionId: WALLET_B, useEmptyPassphrase: false },
            { path: '2', state: { staticSessionId: WALLET_B }, useEmptyPassphrase: true },
        ],
        [
            'any staticSessionId on a device Suite has not read',
            unacquired,
            { staticSessionId: WALLET_B },
            { path: '3', state: { staticSessionId: WALLET_B } },
        ],
    ])('returns %s', (_, device, requestedDevice, expected) => {
        expect(getConnectDevice(device, requestedDevice)).toEqual(expected);
    });
});
