import type { Session, Transport } from '@trezor/transport-common';

import { DeviceCurrentSession } from './DeviceCurrentSession';
import type { IDevice } from '../types/idevice';

// A relay's calls, driven at the transport boundary (queued MessageResponses) so the tests cover
// the callLoop itself, not protobuf framing.

const setup = (responses: { type: string; message: any }[]) => {
    const calls: { name: string; data: any }[] = [];
    const transport = {
        deviceEvents: { once: () => {} },
        call: ({ name, data }: { name: string; data: any }) => {
            calls.push({ name, data });
            const payload = responses.shift();

            return Promise.resolve(
                payload
                    ? { success: true as const, payload }
                    : { success: false as const, error: { code: 'unexpected-call' } },
            );
        },
    } as unknown as Transport;

    const prompt = jest.fn();
    const device = {
        transportPath: 'path',
        protocol: undefined,
        features: { session_id: 'session-id', unlocked: true },
        getThpState: () => undefined,
        prompt,
    } as unknown as IDevice;

    const session = new DeviceCurrentSession(
        device,
        transport,
        '1' as Session,
        {
            debug: () => {},
            warn: () => {},
        } as any,
    );

    return { session, calls, prompt };
};

describe('DeviceCurrentSession: relayCall', () => {
    it('hands a WARD pull back to the relay instead of answering it from the provider', async () => {
        const { session, calls, prompt } = setup([
            { type: 'WardEntryRequest', message: { entry_key: 'ff' } },
        ]);

        const res = await session.relayCall('WardFlushQueue', {});

        expect(res).toEqual({ type: 'WardEntryRequest', message: { entry_key: 'ff' } });
        expect(prompt).not.toHaveBeenCalled();
        expect(calls.map(c => c.name)).toEqual(['WardFlushQueue']);
    });

    it('returns a chain pull and any final response type, with no expected type to name', async () => {
        const { session } = setup([
            { type: 'WardChainRequest', message: { to_counter: 3 } },
            { type: 'WardVerifyChainAck', message: { counter: 3 } },
        ]);

        await expect(session.relayCall('WardVerifyChain', {})).resolves.toMatchObject({
            type: 'WardChainRequest',
        });
        await expect(session.relayCall('WardChainLinkAck', { links: [] })).resolves.toMatchObject({
            type: 'WardVerifyChainAck',
        });
    });

    it('still handles what the user is part of: a button request is acked, not relayed', async () => {
        const { session, calls } = setup([
            { type: 'ButtonRequest', message: { code: 'ButtonRequest_Other' } },
            { type: 'WardRejoinAck', message: { counter: 4, discarded: 1 } },
        ]);
        (session as any).device.emit = () => {};

        await expect(session.relayCall('WardRejoin', { fork_counter: 2 })).resolves.toMatchObject({
            type: 'WardRejoinAck',
        });
        expect(calls.map(c => c.name)).toEqual(['WardRejoin', 'ButtonAck']);
    });

    it('throws a device Failure, as typedCall does', async () => {
        const { session } = setup([
            {
                type: 'Failure',
                message: { code: 'Failure_DataError', message: 'does not descend' },
            },
        ]);

        await expect(session.relayCall('WardVerifyChain', {})).rejects.toThrow('does not descend');
    });

    it('refuses a message name the protocol does not have', async () => {
        const { session, calls } = setup([]);

        await expect(session.relayCall('NotAMessage', {})).rejects.toThrow('may not send');
        expect(calls).toHaveLength(0);
    });

    it('refuses every device message outside the WARD conversation, before it reaches the device', async () => {
        const { session, calls } = setup([]);

        for (const [name, msg] of [
            ['GetPublicKey', { address_n: [0x8000002c] }],
            ['GetAddress', { address_n: [0x8000002c], show_display: false }],
            ['EvoluGetDelegatedIdentityKey', {}],
            ['SignTx', { outputs_count: 1, inputs_count: 1 }],
        ] as const) {
            await expect(session.relayCall(name, msg)).rejects.toThrow('may not send');
        }
        expect(calls).toHaveLength(0);
    });
});
