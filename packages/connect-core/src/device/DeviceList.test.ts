import type { PROTO } from '@trezor/connect-common';
import { parseConnectSettings } from '@trezor/connect-common/src/data/connectSettings';
import { DeviceModelInternal } from '@trezor/device-utils';
import { noopCreateLogger } from '@trezor/logger';
import { protobufManager } from '@trezor/protobuf';

import type { Device } from './Device';
import { DeviceList } from './DeviceList';
import { getLocalFirmwareConfig } from '../data/firmwareInfo';
import * as firmwareReleaseStore from '../data/firmwareReleaseStore';
import { loadProtobufModules } from '../data/protobufLoader';
import * as settingsStore from '../data/settingsStore';

const { createTestTransport } = global.JestMocks;

const CANCEL_RESPONSE = '3f2323000300000000000000000000000000000000';

const waitForNthEventOfType = (
    emitter: { on: (...args: any[]) => any },
    type: string,
    number: number,
) =>
    // wait for all device-connect events
    new Promise<void>(resolve => {
        let i = 0;
        emitter.on(type, () => {
            if (++i === number) {
                resolve();
            }
        });
    });

describe('DeviceList', () => {
    beforeAll(async () => {
        // todo: I don't get it. If we pass empty messages: {} (see getDeviceListParams), tests behave differently.
        const settings = { ...parseConnectSettings({}) };
        settingsStore.set(settings);
        firmwareReleaseStore.init(getLocalFirmwareConfig());
        await loadProtobufModules();
    });

    let list: DeviceList;
    let eventsSpy: jest.Mock;

    beforeEach(() => {
        list = new DeviceList({
            ...parseConnectSettings({}),
            createLogger: noopCreateLogger,
        });
        eventsSpy = jest.fn();
        list.on('transport-start', ({ apiType, initialDeviceCount }) =>
            eventsSpy('transport-start', apiType, initialDeviceCount),
        );
        list.on('transport-error', ({ apiType }) => eventsSpy('transport-error', apiType));
        (
            [
                'device-connect',
                'device-connect_unacquired',
                'device-changed',
                'device-disconnect',
            ] as const
        ).forEach(event => {
            list.on(event, device =>
                eventsSpy(event, device.transport.apiType, device.transportPath),
            );
        });
    });

    afterEach(() => {
        list.dispose();
    });

    it('.init() throws error on unknown transport (string)', async () => {
        await expect(() =>
            list.init({
                // @ts-expect-error
                transports: ['FooBarTransport'],
            }),
        ).rejects.toThrow('init({ transports }) entry is not a valid Transport instance');
    });

    it('.init() throws error on unknown transport (non-Transport object)', async () => {
        await expect(() =>
            list.init({
                // @ts-expect-error
                transports: [{}],
            }),
        ).rejects.toThrow('init({ transports }) entry is not a valid Transport instance');
    });

    it('.init() accepts a pre-built transport instance', async () => {
        const transport = createTestTransport();
        await expect(list.init({ transports: [transport] })).resolves.not.toThrow();
    });

    it('.init() throws async error from transport.init()', async () => {
        const transport = createTestTransport();
        jest.spyOn(transport, 'init').mockImplementation(() =>
            Promise.resolve({
                success: false,
                error: 'unexpected error',
                message: '',
            } as const),
        );

        const init = list.init({ transports: [transport] });
        // transport-error is not emitted yet because list.init is not awaited
        expect(eventsSpy).toHaveBeenCalledTimes(0);
        await init;
        expect(eventsSpy).toHaveBeenCalledTimes(1);
    });

    it('.init() throws async error from transport.enumerate()', async () => {
        const transport = createTestTransport();
        jest.spyOn(transport, 'enumerate').mockImplementation(() =>
            Promise.resolve({
                success: false,
                error: 'unexpected error',
                message: '',
            } as const),
        );

        const init = list.init({ transports: [transport] });
        // transport-error is not emitted yet because list.init is not awaited
        expect(eventsSpy).toHaveBeenCalledTimes(0);
        await init;
        expect(eventsSpy).toHaveBeenCalledTimes(1);
        expect(eventsSpy.mock.calls[0][0]).toEqual('transport-error');
    });

    it('.init() with unacquired device', async () => {
        const transport = createTestTransport({
            openDevice: () =>
                Promise.resolve({ success: false, error: { code: 'wrong previous session' } }),
        });

        await list.init({ transports: [transport] });
        await waitForNthEventOfType(list, 'device-connect_unacquired', 1);

        const events = eventsSpy.mock.calls.map(call => call[0]);
        expect(events).toEqual(['transport-start', 'device-connect_unacquired']);
    });

    it('.init() with disconnected device', async () => {
        const transport = createTestTransport({
            openDevice: () =>
                Promise.resolve({ success: false, error: { code: 'device not found' } }),
        });

        await list.init({ transports: [transport] });

        expect(eventsSpy).toHaveBeenCalledTimes(1);
        expect(eventsSpy.mock.calls[0][0]).toEqual('transport-start');
    });

    it('.init() with unreadable device', async () => {
        const transport = createTestTransport({
            read: () =>
                Promise.resolve({
                    success: true,
                    payload: Buffer.from('3f23230002000000060a046d656f77', 'hex'), // proto.Success
                }),
        });

        await list.init({ transports: [transport] });
        await waitForNthEventOfType(list, 'device-connect_unacquired', 1);

        const events = eventsSpy.mock.calls.map(call => call[0]);
        expect(events).toEqual(['transport-start', 'device-connect_unacquired']);
    });

    it('.init() with connected device', async () => {
        const transport = createTestTransport();

        await list.init({ transports: [transport] });
        await waitForNthEventOfType(list, 'device-connect', 1);

        const events = eventsSpy.mock.calls.map(call => call[0]);
        expect(events).toEqual(['transport-start', 'device-connect']);
    });

    it('.init() with multiple acquired devices', async () => {
        const transport = createTestTransport({
            enumerate: () => ({
                success: true,
                payload: [{ path: '1' }, { path: '2' }, { path: '3' }],
            }),
        });

        await list.init({ transports: [transport] });
        await waitForNthEventOfType(list, 'device-connect', 3);

        // note: acquire - release - connect should be ok.
        // acquire - deviceList._takeAndCreateDevice start (run -> rurInner -> getFeatures -> release) -> deviceList._takeAndCreateDevice end => emit DEVICE.CONNECT
        expect(eventsSpy.mock.calls).toEqual([
            ['transport-start', 'usb', 3],
            ['device-connect', 'usb', '1'],
            ['device-connect', 'usb', '2'],
            ['device-connect', 'usb', '3'],
        ]);
    });

    it('.init() with multiple transports and devices', async () => {
        const transportA = createTestTransport({
            enumerate: () => ({ success: true, payload: [{ path: '1' }, { path: '2' }] }),
            openDevice: (path: string) =>
                (path === '2'
                    ? new Promise(resolve => setTimeout(resolve, 500))
                    : Promise.resolve()
                ).then(() => ({ success: true, payload: [{ path }] })),
        });
        const transportB = createTestTransport({
            enumerate: () => ({
                success: true,
                payload: [{ path: '1' }, { path: '2' }, { path: '3' }],
            }),
            openDevice: (path: string) =>
                path === '2'
                    ? Promise.resolve({ success: false, error: { code: 'device not found' } })
                    : Promise.resolve({ success: true, payload: [{ path }] }),
            type: 'usb2',
        });

        await list.init({ transports: [transportA, transportB] });
        await waitForNthEventOfType(list, 'device-connect', 4);

        expect(eventsSpy.mock.calls).toEqual([
            ['transport-start', 'usb', 2],
            ['transport-start', 'usb2', 3],
            ['device-connect', 'usb', '1'],
            ['device-connect', 'usb', '2'],
            ['device-connect', 'usb2', '1'],
            ['device-connect', 'usb2', '3'],
        ]);
    });

    it('multiple devices connected after .init()', async () => {
        let onChangeCallback = (..._args: any[]) => {};
        const transport = createTestTransport({
            enumerate: () => ({ success: true, payload: [] }),
            on: (eventName: string, callback: typeof onChangeCallback) => {
                if (eventName === 'transport-interface-change') {
                    onChangeCallback = callback;
                }
            },
        });

        await list.init({ transports: [transport] });

        // emit TRANSPORT.CHANGE 3 times
        onChangeCallback([{ path: '1' }, { path: '2' }]);
        onChangeCallback([{ path: '1' }, { path: '3' }]); // path 2 disconnected, path 3 connected
        onChangeCallback([{ path: '1' }, { path: '3' }, { path: '4' }]); // path 4 connected

        // wait for all device-connect events
        await waitForNthEventOfType(list, 'device-connect', 3);

        expect(eventsSpy.mock.calls).toEqual([
            ['transport-start', 'usb', 0],
            ['device-connect', 'usb', '1'],
            ['device-connect', 'usb', '3'],
            ['device-connect', 'usb', '4'],
        ]);
    });

    it('FIRMWARE_VERSION_CHANGED event', async () => {
        let readCount = 0;
        const transport = createTestTransport({
            read: () => {
                let res: string;
                if (readCount === 0) {
                    // cancel response
                    res = '3f2323000300000000000000000000000000000000';
                } else if (readCount === 1) {
                    // features
                    res =
                        // headers
                        `3f2323001100000017` +
                        // { major_version: 2, minor_version: 0, patch_version: 0, model: 'T', initialized: false, device_id: 'device-id' }
                        `10021800200${0}32096465766963652d69646000aa010154`;
                } else {
                    // features
                    res =
                        // headers
                        `3f2323001100000017` +
                        // { major_version: 2, minor_version: 0, patch_version: 1, model: 'T', initialized: false, device_id: 'device-id' }
                        `10021800200${1}32096465766963652d69646000aa010154`;
                }
                readCount++;

                return Promise.resolve({
                    success: true,
                    payload: Buffer.from(res, 'hex'),
                });
            },
        });

        await list.init({ transports: [transport] });
        await waitForNthEventOfType(list, 'device-connect', 1);

        const device = list.getOnlyDevice();
        if (!device) throw new Error('Device is missing');

        const spyEvent = jest.fn();
        device.on('device-firmware_version_changed', spyEvent);

        // Initialize > GetFeatures
        await device.acquire();
        await device.initialize(false);
        await device.release();

        expect(spyEvent.mock.calls[0][0]).toMatchObject({
            oldVersion: [2, 0, 0],
            newVersion: [2, 0, 1],
        });
    });

    describe('features change at the same path', () => {
        const firmwareFeatures: Partial<PROTO.Features> = {
            major_version: 2,
            minor_version: 0,
            patch_version: 0,
            model: 'T',
            internal_model: DeviceModelInternal.T2T1,
            revision: 'aa',
            initialized: false,
            device_id: 'device-a',
        };

        const encodeFeaturesResponse = (features: Partial<PROTO.Features>) => {
            const { messageType, message } = protobufManager.encode('Features', features);
            const header = Buffer.alloc(9);
            header.write('?##', 0, 'ascii');
            header.writeUInt16BE(messageType, 3);
            header.writeUInt32BE(message.length, 5);

            return Buffer.concat([header, message]);
        };

        // Reads the first features on connect, then the second ones on initialize.
        const connectAndReinitialize = async (
            connectFeatures: Partial<PROTO.Features>,
            initializeFeatures: Partial<PROTO.Features>,
            beforeReinitialize?: (device: Device) => void,
        ) => {
            let readCount = 0;
            const transport = createTestTransport({
                read: () => {
                    let payload: Buffer;
                    if (readCount === 0) {
                        payload = Buffer.from(CANCEL_RESPONSE, 'hex');
                    } else if (readCount === 1) {
                        payload = encodeFeaturesResponse(connectFeatures);
                    } else {
                        payload = encodeFeaturesResponse(initializeFeatures);
                    }
                    readCount++;

                    return Promise.resolve({ success: true, payload });
                },
            });

            await list.init({ transports: [transport] });
            await waitForNthEventOfType(list, 'device-connect', 1);

            const device = list.getOnlyDevice();
            if (!device) throw new Error('Device is missing');

            const versionChangedSpy = jest.fn();
            device.on('device-firmware_version_changed', versionChangedSpy);
            beforeReinitialize?.(device);

            await device.acquire();
            await device.initialize(false);
            await device.release();

            return { device, versionChangedSpy };
        };

        let consoleErrorSpy: jest.SpyInstance;

        beforeEach(() => {
            consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
        });

        afterEach(() => {
            consoleErrorSpy.mockRestore();
        });

        it('does not emit FIRMWARE_VERSION_CHANGED after bootloader mode', async () => {
            const { versionChangedSpy } = await connectAndReinitialize(
                {
                    ...firmwareFeatures,
                    bootloader_mode: true,
                    minor_version: 1,
                    patch_version: 10,
                    revision: undefined,
                },
                { ...firmwareFeatures, minor_version: 8, patch_version: 10 },
            );

            expect(versionChangedSpy).not.toHaveBeenCalled();
            expect(consoleErrorSpy).not.toHaveBeenCalled();
        });

        it('logs the changed fields when a different device appears', async () => {
            const { versionChangedSpy } = await connectAndReinitialize(firmwareFeatures, {
                ...firmwareFeatures,
                internal_model: DeviceModelInternal.T3T1,
                patch_version: 1,
                revision: 'bb',
                device_id: 'device-b',
            });

            expect(versionChangedSpy).not.toHaveBeenCalled();
            expect(consoleErrorSpy).toHaveBeenCalledWith('Different deviceId on the same session', {
                oldModel: 'T2T1',
                newModel: 'T3T1',
                oldVersion: '2.0.0',
                newVersion: '2.0.1',
                oldRevision: 'aa',
                newRevision: 'bb',
            });
        });

        it('does not log when only the device id changes', async () => {
            const { versionChangedSpy } = await connectAndReinitialize(firmwareFeatures, {
                ...firmwareFeatures,
                initialized: true,
                device_id: 'device-b',
            });

            expect(versionChangedSpy).not.toHaveBeenCalled();
            expect(consoleErrorSpy).not.toHaveBeenCalled();
        });

        const setPassedHashCheck = (device: Device) =>
            device.setAuthenticityChecks({ success: true });

        it.each<[string, Partial<PROTO.Features>]>([
            ['the version changes', { patch_version: 1 }],
            ['the device id changes', { device_id: 'device-b' }],
        ])('resets the authenticity checks when %s', async (_, changedFeatures) => {
            const { device } = await connectAndReinitialize(
                firmwareFeatures,
                { ...firmwareFeatures, ...changedFeatures },
                setPassedHashCheck,
            );

            expect(device.getAuthenticityChecks()).toEqual({
                firmwareRevision: null,
                firmwareHash: null,
            });
        });

        it('keeps the authenticity checks when the features are the same', async () => {
            const { device } = await connectAndReinitialize(
                firmwareFeatures,
                firmwareFeatures,
                setPassedHashCheck,
            );

            expect(device.getAuthenticityChecks().firmwareHash).toEqual({ success: true });
        });
    });
});
