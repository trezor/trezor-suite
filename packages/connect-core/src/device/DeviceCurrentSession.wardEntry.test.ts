import { DEVICE } from '@trezor/connect-common';
import type { Session, Transport } from '@trezor/transport-common';

import { DeviceCurrentSession, RELAY_DEVICE_CALLS } from './DeviceCurrentSession';
import type { IDevice } from '../types/idevice';

// The WARD loopback: firmware interrupts a call with WardEntryRequest and the host must answer
// WardEntryAck on the SAME call. Driven at the transport boundary (queued MessageResponses) so the
// test covers the callLoop arm itself, not protobuf framing.

const ACK = { proof: [], witness_entry_key: 'aa', witness_commit: 'bb' };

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

describe('DeviceCurrentSession: WardEntryRequest loopback', () => {
    it('answers the device pull with WardEntryAck and resumes the same call', async () => {
        const { session, calls, prompt } = setup([
            { type: 'WardEntryRequest', message: { entry_key: 'ff' } },
            { type: 'WardLeafAck', message: { entry_key: 'ff', counter: 3 } },
        ]);
        prompt.mockResolvedValue({ success: true, payload: ACK });

        const result = await session.typedCall('WardGetEntry', 'WardLeafAck', {
            app_id: 'TEST',
            identifier: 'entry',
        });

        expect(prompt).toHaveBeenCalledWith(DEVICE.WARD_ENTRY, { request: { entry_key: 'ff' } });
        expect(calls.map(c => c.name)).toEqual(['WardGetEntry', 'WardEntryAck']);
        expect(calls[1]?.data).toEqual(ACK);
        expect(result.message).toEqual({ entry_key: 'ff', counter: 3 });
    });

    it('cancels the call when the provider fails, instead of leaving the device waiting', async () => {
        const { session, calls, prompt } = setup([
            { type: 'WardEntryRequest', message: { entry_key: 'ff' } },
            { type: 'Success', message: {} },
        ]);
        prompt.mockResolvedValue({
            success: false,
            error: new Error('wardProvider.serveEntry is not implemented'),
        });

        await expect(
            session.typedCall('WardGetEntry', 'WardLeafAck', { app_id: 'TEST', identifier: 'e' }),
        ).rejects.toThrow('wardProvider.serveEntry is not implemented');

        expect(calls.map(c => c.name)).toEqual(['WardGetEntry', 'Cancel']);
    });
});

const SYNC = { method: 'sync', params: { rejoin: false } };
const REJOIN = { method: 'sync', params: { rejoin: true } };
const FLUSH = { method: 'flush', params: {} };

describe('DeviceCurrentSession: relayCall', () => {
    it('hands a WARD pull back to the relay instead of answering it from the provider', async () => {
        const { session, calls, prompt } = setup([
            { type: 'WardEntryRequest', message: { entry_key: 'ff' } },
        ]);

        const res = await session.relayCall('WardFlushQueue', {}, FLUSH);

        expect(res).toEqual({ type: 'WardEntryRequest', message: { entry_key: 'ff' } });
        expect(prompt).not.toHaveBeenCalled();
        expect(calls.map(c => c.name)).toEqual(['WardFlushQueue']);
    });

    it('returns a chain pull and any final response type, with no expected type to name', async () => {
        const { session } = setup([
            { type: 'WardChainRequest', message: { to_counter: 3 } },
            { type: 'WardAdoptAck', message: { counter: 3 } },
        ]);

        await expect(session.relayCall('WardVerifyChain', {}, SYNC)).resolves.toMatchObject({
            type: 'WardChainRequest',
        });
        await expect(
            session.relayCall('WardChainLinkAck', { links: [] }, SYNC),
        ).resolves.toMatchObject({
            type: 'WardAdoptAck',
        });
    });

    it('still handles what the user is part of: a button request is acked, not relayed', async () => {
        const { session, calls } = setup([
            { type: 'ButtonRequest', message: { code: 'ButtonRequest_Other' } },
            { type: 'WardAdoptAck', message: { counter: 4, discarded: 1 } },
        ]);
        (session as any).device.emit = () => {};

        await expect(
            session.relayCall('WardVerifyChain', { fork_counter: 2 }, REJOIN),
        ).resolves.toMatchObject({
            type: 'WardAdoptAck',
        });
        expect(calls.map(c => c.name)).toEqual(['WardVerifyChain', 'ButtonAck']);
    });

    it('throws a device Failure, as typedCall does', async () => {
        const { session } = setup([
            {
                type: 'Failure',
                message: { code: 'Failure_DataError', message: 'does not descend' },
            },
        ]);

        await expect(session.relayCall('WardVerifyChain', {}, SYNC)).rejects.toThrow(
            'does not descend',
        );
    });

    it('refuses a message name the protocol does not have', async () => {
        const { session, calls } = setup([]);

        await expect(session.relayCall('NotAMessage', {}, SYNC)).rejects.toThrow('may not send');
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
            await expect(session.relayCall(name, msg, SYNC)).rejects.toThrow('may not send');
        }
        expect(calls).toHaveLength(0);
    });
});

// The table every relay holds: the Python and Rust relays' tests assert the same rows.
const PINNED: Record<string, string[]> = {
    openStore: ['WardSync'],
    sync: ['WardSync', 'WardVerifyChain', 'WardRollForward', 'WardCatchUp', 'WardChainLinkAck'],
    catchUp: ['WardCatchUp', 'WardChainLinkAck'],
    flush: [
        'WardSync',
        'WardVerifyChain',
        'WardRollForward',
        'WardCatchUp',
        'WardChainLinkAck',
        'WardFlushQueue',
        'WardEntryAck',
    ],
    applyResult: [
        'WardSync',
        'WardVerifyChain',
        'WardRollForward',
        'WardCatchUp',
        'WardChainLinkAck',
    ],
    revert: ['WardSync', 'WardRollback', 'WardChainLinkAck', 'WardVerifyChain', 'WardRollForward'],
    adversarialCatchUpToOlderHead: ['WardCatchUp', 'WardChainLinkAck'],
};

// each with a body the session's schema accepts
const WARD_CALLS: Record<string, Record<string, unknown>> = {
    WardSync: {},
    WardVerifyChain: {},
    WardRollForward: { links: [] },
    WardCatchUp: { to_counter: 3 },
    WardRollback: {},
    WardFlushQueue: {},
    WardEntryAck: { proof: [] },
    WardChainLinkAck: { links: [] },
    WardGetEntry: {},
};

describe('DeviceCurrentSession: what each relayed wardd call may send', () => {
    it('holds the table every relay holds', () => {
        const sorted = (table: Readonly<Record<string, readonly string[]>>) =>
            Object.fromEntries(Object.entries(table).map(([m, names]) => [m, [...names].sort()]));

        expect(sorted(RELAY_DEVICE_CALLS)).toEqual(sorted(PINNED));
    });

    it.each([...Object.keys(PINNED), 'status', 'serveEntry', 'recoveryTargets', 'constructor'])(
        '%s reaches the device with its own messages only',
        async method => {
            // not `PINNED[method]`: `constructor` is on every object's prototype
            const allowed = Object.entries(PINNED).find(([m]) => m === method)?.[1] ?? [];
            for (const [name, msg] of Object.entries(WARD_CALLS)) {
                const { session, calls } = setup([{ type: 'Success', message: {} }]);
                const sent = session.relayCall(name, msg, { method, params: {} });
                if (allowed.includes(name)) {
                    await expect(sent).resolves.toMatchObject({ type: 'Success' });
                    expect(calls.map(c => c.name)).toEqual([name]);
                } else {
                    await expect(sent).rejects.toThrow(
                        `a relay may not send ${name} during ${method}`,
                    );
                    expect(calls).toHaveLength(0);
                }
            }
        },
    );

    it.each([
        ['sync', true],
        ['sync', false],
        ['sync', undefined],
        ['sync', 'yes'],
        ['flush', true],
        ['applyResult', true],
        ['revert', true],
    ])('a rejoin during %s with rejoin %p', async (method, rejoin) => {
        const { session, calls } = setup([{ type: 'WardAdoptAck', message: { counter: 5 } }]);
        const sent = session.relayCall(
            'WardVerifyChain',
            { fork_counter: 2, to_counter: 5 },
            { method, params: { rejoin } },
        );
        if (method === 'sync' && rejoin === true) {
            await expect(sent).resolves.toMatchObject({ type: 'WardAdoptAck' });
            expect(calls.map(c => c.name)).toEqual(['WardVerifyChain']);
        } else {
            await expect(sent).rejects.toThrow(
                `a relay may not send a rejoin during ${method} without rejoin: true`,
            );
            expect(calls).toHaveLength(0);
        }
    });

    it('a WardVerifyChain without fork_counter is no rejoin, and the MVP syncs by catching up', async () => {
        for (const method of ['sync', 'flush', 'applyResult', 'revert']) {
            const { session } = setup([{ type: 'WardAdoptAck', message: {} }]);
            await expect(
                session.relayCall('WardVerifyChain', { to_counter: 3 }, { method, params: {} }),
            ).resolves.toMatchObject({ type: 'WardAdoptAck' });
        }
        for (const method of ['sync', 'flush', 'applyResult', 'catchUp']) {
            const { session } = setup([{ type: 'WardAdoptAck', message: {} }]);
            await expect(
                session.relayCall('WardCatchUp', { to_counter: 3 }, { method, params: {} }),
            ).resolves.toMatchObject({ type: 'WardAdoptAck' });
        }
    });
});
