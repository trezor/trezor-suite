import { type Device } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { DeviceModelInternal } from '@trezor/device-utils';

import { type Options, isDeviceCompatible, validateConditions } from './messageSystemUtils';

describe('device conditions', () => {
    const options: Options = {
        settings: { tor: false, enabledNetworks: [] },
        countryCode: null,
    };
    const condition: Device = {
        model: 'T3W1',
        vendor: 'trezor.io',
        variant: 'universal',
        firmwareRevision: 'ABC',
        firmware: '2.9.1',
        bootloader: '2.0.4',
    };

    it('matches an empty device list only when no device is present', () => {
        const device = mockSuiteDevice({ type: 'unacquired' });

        expect(validateConditions({ devices: [] }, options)).toBe(true);
        expect(validateConditions({ devices: [] }, { ...options, device })).toBe(false);
        expect(validateConditions({ devices: [condition] }, { ...options, device })).toBe(false);
    });

    it('checks firmware and bootloader versions separately in bootloader mode', () => {
        const device = mockSuiteDevice(
            { mode: 'bootloader' },
            {
                internal_model: DeviceModelInternal.T3W1,
                vendor: 'TREZOR.IO',
                revision: 'abc',
                major_version: 2,
                minor_version: 0,
                patch_version: 4,
                fw_major: 2,
                fw_minor: 9,
                fw_patch: 1,
            },
        );

        expect(validateConditions({ devices: [condition] }, { ...options, device })).toBe(true);
        expect(isDeviceCompatible([{ ...condition, firmware: '2.0.4' }], device)).toBe(false);
        expect(isDeviceCompatible([{ ...condition, bootloader: '2.9.1' }], device)).toBe(false);
    });

    it('requires all requested THP pairing methods and matching protocol properties', () => {
        const device = mockSuiteDevice(
            {
                thp: {
                    channel: '',
                    credentials: [],
                    properties: {
                        internal_model: 'T3W1',
                        model_variant: 1,
                        protocol_version_major: 2,
                        protocol_version_minor: 0,
                        pairing_methods: ['CodeEntry', 'QrCode'],
                    },
                },
            },
            { internal_model: DeviceModelInternal.T3W1, vendor: 'trezor.io', revision: 'abc' },
        );
        const target: Device = {
            ...condition,
            firmware: '*',
            bootloader: '*',
            thpProperties: {
                internalModel: 't3w1',
                modelVariant: 1,
                protocolVersionMajor: 2,
                protocolVersionMinor: 0,
                pairingMethods: ['QrCode', 'CodeEntry'],
            },
        };

        expect(validateConditions({ devices: [target] }, { ...options, device })).toBe(true);
        expect(
            isDeviceCompatible(
                [{ ...target, thpProperties: { pairingMethods: ['CodeEntry', 'NFC'] } }],
                device,
            ),
        ).toBe(false);
        expect(
            isDeviceCompatible([{ ...target, thpProperties: { protocolVersionMinor: 1 } }], device),
        ).toBe(false);
        expect(isDeviceCompatible([target], { ...device, thp: undefined })).toBe(false);
    });
});
