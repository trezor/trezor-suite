import { UI_EVENTS } from '@trezor/connect-common';

import ContactAuthorize from './contactAuthorize';
import ContactGetIdentity from './contactGetIdentity';
import type { Device } from '../../device/Device';

const pubkey = 'ab'.repeat(32);

const createAuthorize = (params: object = {}) =>
    new ContactAuthorize({
        payload: {
            method: 'contactAuthorize',
            __experimental: true,
            pubkey,
            name: 'Alice',
            ...params,
        },
    } as any);

const createGetIdentity = (params: object = {}) =>
    new ContactGetIdentity({
        payload: { method: 'contactGetIdentity', __experimental: true, ...params },
    } as any);

const createDevice = (model: string, version: number[], typedCall = jest.fn()) =>
    ({
        features: { internal_model: model },
        firmwareStatus: 'valid',
        isBootloader: () => false,
        isSeedless: () => false,
        getVersion: () => version,
        getCommands: () => ({ typedCall }),
    }) as unknown as Device;

describe('contact methods', () => {
    it.each([
        ['contactAuthorize', createAuthorize],
        ['contactGetIdentity', createGetIdentity],
    ])('%s needs firmware with contacts and __experimental', (_, create) => {
        const checkFirmwareRange = (model: string, version: number[]) => {
            const method = create();
            method.setDevice(createDevice(model, version));

            return method.checkFirmwareRange();
        };

        expect(checkFirmwareRange('T1B1', [1, 99, 0])).toBe(UI_EVENTS.FIRMWARE_NOT_SUPPORTED);
        expect(checkFirmwareRange('T3T1', [2, 13, 2])).toBe(UI_EVENTS.FIRMWARE_OLD);
        expect(checkFirmwareRange('T3T1', [2, 13, 3])).toBeUndefined();
        expect(() => create({ __experimental: undefined })).toThrow();
    });

    it('returns the identity and the authorization of the device', async () => {
        const identity = createGetIdentity({ showOnTrezor: true });
        const getIdentity = jest.fn().mockResolvedValue({ message: { pubkey } });
        identity.setDevice(createDevice('T3T1', [2, 13, 3], getIdentity));

        await expect(identity.run()).resolves.toEqual({ pubkey });
        expect(getIdentity).toHaveBeenCalledWith('ContactGetIdentity', 'ContactIdentity', {
            show_display: true,
        });

        const authorization = createAuthorize();
        const authorize = jest.fn().mockResolvedValue({ message: { mac: 'ef' } });
        authorization.setDevice(createDevice('T3T1', [2, 13, 3], authorize));

        await expect(authorization.run()).resolves.toEqual({ mac: 'ef' });
        expect(authorize).toHaveBeenCalledWith('ContactAuthorize', 'ContactAuthorization', {
            pubkey,
            name: 'Alice',
        });
    });

    it.each(['A', 'Alice & Bob', '~'.repeat(32)])('accepts the name %j', name => {
        expect(() => createAuthorize({ name })).not.toThrow();
    });

    it.each(['', ' Alice', 'Alice ', 'Alice\n', 'Žofie', 'A\u200bB', 'A'.repeat(33)])(
        'refuses the name %j, which the device would not show',
        name => {
            expect(() => createAuthorize({ name })).toThrow('Contact name');
        },
    );

    it('refuses a pubkey that is not x-only', () => {
        expect(() => createAuthorize({ pubkey: `02${pubkey}` })).toThrow('Contact pubkey');
    });
});
