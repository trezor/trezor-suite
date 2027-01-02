import { UI_EVENTS } from '@trezor/connect-common';

import GetAddress from './getAddress';
import type { Device } from '../device/Device';

const ADDRESS = 'tb1qkvwu9g3k2pdxewfqr7syz89r3gj557l3uuf9r9';
const path = "m/84'/1'/0'/0/0";
const contact = { pubkey: 'ab'.repeat(32), signature: 'cd'.repeat(64) };

const createMethod = (params: object, deviceContact: object = {}) => {
    const getAddress = jest.fn(({ contact_attestation }) =>
        Promise.resolve({
            address: ADDRESS,
            mac: null,
            // Decoded as an empty object when the device sends none.
            contact: contact_attestation ? deviceContact : {},
        }),
    );
    const method = new GetAddress({
        payload: { method: 'getAddress', path, coin: 'test', ...params },
    } as any);
    method.setDevice({
        features: { internal_model: 'T3T1' },
        firmwareStatus: 'valid',
        isBootloader: () => false,
        isSeedless: () => false,
        getVersion: () => [2, 13, 2],
        getCommands: () => ({ getAddress }),
    } as unknown as Device);

    return { getAddress, method };
};

const context = { sendCoreMessage: jest.fn(), createUiPromise: jest.fn() } as any;

describe('GetAddress with a contact attestation', () => {
    it('requires firmware with contacts only when the attestation is requested', () => {
        const bundle = [{ path }, { path, contactAttestation: true }];

        expect(createMethod({}).method.checkFirmwareRange()).toBeUndefined();
        expect(createMethod({ contactAttestation: true }).method.checkFirmwareRange()).toBe(
            UI_EVENTS.FIRMWARE_OLD,
        );
        expect(createMethod({ bundle }).method.checkFirmwareRange()).toBe(UI_EVENTS.FIRMWARE_OLD);
    });

    it('omits the experimental field when attestation is explicitly disabled', async () => {
        const { getAddress, method } = createMethod({ contactAttestation: false });

        await method.run(context);

        expect(getAddress.mock.calls.map(([proto]) => proto.contact_attestation)).toEqual([
            undefined,
            undefined,
        ]);
    });

    it('returns the attestation and asks for it once', async () => {
        const { getAddress, method } = createMethod(
            { contactAttestation: true },
            { ...contact, name: null, mac: null },
        );

        await expect(method.run(context)).resolves.toMatchObject({ address: ADDRESS, contact });
        expect(
            getAddress.mock.calls.map(([proto]) => [proto.show_display, proto.contact_attestation]),
        ).toEqual([
            [false, undefined],
            [true, true],
        ]);
    });

    it.each([
        ['was not requested', {}],
        ['was not made by the device', { contactAttestation: true }],
    ])('returns no contact when the attestation %s', async (_, params) => {
        const { method } = createMethod(params);

        await expect(method.run(context)).resolves.not.toHaveProperty('contact');
    });
});
