import { UI_EVENTS } from '@trezor/connect-common';
import type { DeviceModelInternal } from '@trezor/device-utils';
import type { VersionArray } from '@trezor/utils';

import SignTransaction from './signTransaction';
import type { Device } from '../device/Device';

const PREV_HASH = 'ab'.repeat(32);

const contact = {
    pubkey: 'ab'.repeat(32),
    signature: 'cd'.repeat(64),
    name: 'Alice',
    mac: 'ef'.repeat(32),
};

const createMethod = (output: object, params: object = {}) =>
    new SignTransaction({
        payload: {
            method: 'signTransaction',
            coin: 'test',
            inputs: [
                {
                    address_n: "m/84'/1'/0'/0/0",
                    prev_hash: PREV_HASH,
                    prev_index: 0,
                    amount: '2000',
                },
            ],
            outputs: [
                {
                    address: 'tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsx',
                    amount: '1000',
                    ...output,
                },
            ],
            refTxs: [
                {
                    hash: PREV_HASH,
                    version: 2,
                    inputs: [
                        { prev_hash: 'cd'.repeat(32), prev_index: 0, script_sig: '', sequence: 0 },
                    ],
                    bin_outputs: [{ amount: '2000', script_pubkey: '' }],
                    lock_time: 0,
                },
            ],
            ...params,
        },
    } as any);

const checkFirmwareRange = (
    output: object,
    model: keyof typeof DeviceModelInternal,
    version: VersionArray,
) => {
    const method = createMethod(output);
    method.setDevice({
        features: { internal_model: model },
        firmwareStatus: 'valid',
        isBootloader: () => false,
        isSeedless: () => false,
        getVersion: () => version,
    } as unknown as Device);

    return method.checkFirmwareRange();
};

describe('SignTransaction with a contact', () => {
    it('is not supported on T1B1, however new its firmware is', () => {
        expect(checkFirmwareRange({ contact }, 'T1B1', [1, 99, 0])).toBe(
            UI_EVENTS.FIRMWARE_NOT_SUPPORTED,
        );
    });

    it.each(['T2T1', 'T2B1', 'T3B1', 'T3T1', 'T3W1', 'UNKNOWN'] as const)(
        'requires firmware with contacts on %s',
        model => {
            expect(checkFirmwareRange({ contact }, model, [2, 13, 2])).toBe(UI_EVENTS.FIRMWARE_OLD);
            expect(checkFirmwareRange({ contact }, model, [2, 13, 3])).toBeUndefined();
        },
    );

    it('does not limit a transaction without a contact', () => {
        expect(checkFirmwareRange({}, 'T1B1', [1, 13, 0])).toBeUndefined();
        expect(checkFirmwareRange({}, 'T3T1', [2, 13, 2])).toBeUndefined();
    });

    it('refuses a contact together with payment requests', () => {
        const params = { paymentRequests: [{}] };

        expect(() => createMethod({ contact }, params)).toThrow(
            'Contact cannot be combined with paymentRequests',
        );
    });
});
