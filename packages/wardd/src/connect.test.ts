/**
 * THE CONNECT BINDING END TO END: Connect's `wardRelay` method and its
 * wardd client, against the real wardd socket and host, with the fake device standing behind
 * `relayCall` where Connect's device session would be.
 *
 * What it pins is the seam itself -- the frames Connect puts on the wire, the device replies it
 * carries back (pulls and Failures included), wardd's error codes surviving into Connect's error.
 */
// eslint-disable-next-line @typescript-eslint/no-restricted-imports -- the wardd binding is not public API yet: the barrel takes no code exports (#27376)
import WardRelay from '@trezor/connect-core/src/api/ward/wardRelay';
// eslint-disable-next-line @typescript-eslint/no-restricted-imports -- the wardd binding is not public API yet: the barrel takes no code exports (#27376)
import {
    type RelayContext,
    relayRefusal,
} from '@trezor/connect-core/src/device/DeviceCurrentSession';
// eslint-disable-next-line @typescript-eslint/no-restricted-imports -- the wardd binding is not public API yet: the barrel takes no code exports (#27376)
import { createWarddProvider } from '@trezor/connect-core/src/ward/createWarddProvider';
// eslint-disable-next-line @typescript-eslint/no-restricted-imports -- the wardd binding is not public API yet: the barrel takes no code exports (#27376)
import { deriveWardOwnerId } from '@trezor/connect-core/src/ward/deriveWardOwnerSecret';
// eslint-disable-next-line @typescript-eslint/no-restricted-imports -- the wardd binding is not public API yet: the barrel takes no code exports (#27376)
import { WarddClient, stripAbsent } from '@trezor/connect-core/src/ward/warddClient';
import { MessagesSchema, protobufManager } from '@trezor/protobuf';
import * as commonProto from '@trezor/protobuf/src/definitions/messages-common_pb';
import * as wardConnectProto from '@trezor/protobuf/src/definitions/messages-ward-connect_pb';
import * as wardProto from '@trezor/protobuf/src/definitions/messages-ward_pb';
import * as messagesProto from '@trezor/protobuf/src/definitions/messages_pb';
import * as optionsProto from '@trezor/protobuf/src/definitions/options_pb';
import { Assert } from '@trezor/schema-utils';
import { toHex, wardOwnerId } from '@trezor/ward-core';

import { startServer } from './server';
import { Wardd } from './service';
import { FakeDevice, newWallet } from '../mocks/mockDevice';
import { tmpSocketPath } from '../mocks/mockLineClient';

const TOKEN = 'connect-test';

protobufManager.load([
    wardConnectProto,
    wardProto,
    commonProto,
    messagesProto,
    optionsProto,
] as never);

/**
 * THROUGH CONNECT'S REAL CODEC, both ways, as the device session does. Going out, Connect must be
 * able to encode what wardd sent, and the device sees the wire -- absent is absent. Coming back,
 * the reply is exactly what Connect's decoder makes of it: absent submessages as `{}`, absent
 * scalars as `null`, absent lists as `[]`. A mock that skipped this hid a real-device failure.
 */
const throughCodec = (name: string, message: Record<string, unknown>) => {
    const { message: wire } = protobufManager.encode(name, message);

    return protobufManager.decode(name, wire).message as Record<string, unknown>;
};

/** A WardRelay method whose device session is the fake device. */
const relay = (device: FakeDevice, socket: string, payload: Record<string, unknown>) => {
    const method = new WardRelay({
        id: 1,
        payload: { method: 'wardRelay', token: TOKEN, socket, ...payload },
    } as never);
    const relayCall = jest.fn(
        async (name: string, message: Record<string, unknown>, relayed: RelayContext) => {
            // the session's refusal of what this wardd call may not send, as `relayCall` runs it
            const refusal = relayRefusal(relayed, name, message);
            if (refusal) {
                const { ERRORS } = await import('@trezor/connect-common/src/constants');
                throw ERRORS.TypedError('Method_InvalidParameter', refusal);
            }
            // the session's schema check on what it SENDS, as `relayCall` runs it: stricter than the
            // encoder (repeated fields must be present), and it refused an ack the encoder took
            Assert(
                (MessagesSchema.MessageType.properties as unknown as Record<string, never>)[name]!,
                message,
            );
            const reply = await device.call({
                name,
                message: stripAbsent(throughCodec(name, message)),
            });
            if (reply.name === 'Failure') {
                // as the session does: a device Failure throws a TrezorError
                const { ERRORS } = await import('@trezor/connect-common/src/constants');
                throw new ERRORS.TrezorError('Failure_DataError', String(reply.message.message));
            }

            return { type: reply.name, message: throughCodec(reply.name, reply.message as never) };
        },
    );
    method.getDevice = () => ({ getCommands: () => ({ relayCall }) }) as never;

    return { run: () => method.run(), relayCall };
};

describe('Connect wardRelay against wardd', () => {
    let server: Awaited<ReturnType<typeof startServer>>;
    let url: string;

    beforeEach(async () => {
        const wardd = await Wardd.create({ dataDir: null, memory: true });
        server = await startServer({ wardd, token: TOKEN, socketPath: tmpSocketPath() });
        url = server.socketPath;
    });
    afterEach(() => server.close());

    it('syncs a fresh wallet, asking the device for its ward_id', async () => {
        const device = new FakeDevice();
        const { run, relayCall } = relay(device, url, { op: 'sync' });
        await expect(run()).resolves.toMatchObject({ counter: 0, how: 'verifyChain' });
        // WardSync once to name the wallet, then the conversation's own round
        expect(relayCall.mock.calls.map(([name]) => name)).toEqual([
            'WardSync',
            'WardSync',
            'WardVerifyChain',
        ]);
        expect(device.online).toBe(true);
    });

    it('flushes a batch in one session, pulls carried back to wardd', async () => {
        const device = new FakeDevice();
        for (const name of ['a', 'b', 'c']) device.enqueue(name, `addr-${name}`);
        const { run, relayCall } = relay(device, url, {
            op: 'flush',
            maxBatch: 8,
            wardId: toHex(device.wardId),
        });
        await expect(run()).resolves.toMatchObject({ counter: 3, published: 1, remaining: 0 });
        expect(relayCall.mock.calls.filter(([name]) => name === 'WardEntryAck')).toHaveLength(3);
        expect(device.queue).toHaveLength(0);
    });

    it('brings a second device up along the chain, then reports both heads', async () => {
        const keys = newWallet();
        const a = new FakeDevice(keys);
        a.enqueue('x', '1');
        a.enqueue('y', '2');
        await relay(a, url, { op: 'flush' }).run();
        const b = new FakeDevice(keys);
        await expect(relay(b, url, { op: 'sync' }).run()).resolves.toMatchObject({
            counter: 2,
            how: 'verifyChain',
        });
        await expect(
            relay(b, url, { op: 'status', wardId: toHex(b.wardId) }).run(),
        ).resolves.toMatchObject({ counter: 2, wmCounter: 2 });
    });

    it('walks a second device up the chain with catchUp, persisting nothing', async () => {
        const keys = newWallet();
        const a = new FakeDevice(keys);
        a.enqueue('x', '1');
        a.enqueue('y', '2');
        await relay(a, url, { op: 'flush' }).run();
        const b = new FakeDevice(keys);
        const { run, relayCall } = relay(b, url, { op: 'catchUp' });
        await expect(run()).resolves.toMatchObject({ counter: 2 });
        // WardCatchUp through Connect's codec, then the chain walk it asks for
        expect(relayCall.mock.calls.map(([name]) => name)).toEqual([
            'WardSync',
            'WardCatchUp',
            'WardChainLinkAck',
        ]);
        expect(b.provisional?.counter).toBe(2);
        expect(b.head.counter).toBe(0);
        expect(b.online).toBe(false);
    });

    it("keeps wardd's refusal code in Connect's error", async () => {
        const device = new FakeDevice();
        const other = new FakeDevice();
        // the store opened is another wallet's, so the device's WardSync does not match it
        const { run } = relay(device, url, { op: 'sync', wardId: toHex(other.wardId) });
        await expect(run()).rejects.toThrow('wardd bad_request');
    });

    it('carries a device Failure back to wardd, which ends the call as device_failure', async () => {
        const device = new FakeDevice();
        await relay(device, url, { op: 'sync' }).run();
        const refusing = relay(device, url, { op: 'sync' });
        refusing.relayCall.mockImplementation(async (name: string, message: any) => {
            if (name === 'WardVerifyChain') {
                const { ERRORS } = await import('@trezor/connect-common/src/constants');
                throw new ERRORS.TrezorError('Failure_DataError', 'refused');
            }
            const reply = await device.call({ name, message });

            return { type: reply.name, message: reply.message };
        });
        await expect(refusing.run()).rejects.toThrow('wardd device_failure: refused');
    });
});

describe('Connect wardRelay against a wardd without a WM (the MVP)', () => {
    it('flushes and syncs through WardCatchUp, which sync and flush may send', async () => {
        const wardd = await Wardd.create({ dataDir: null, memory: true, withoutWm: true });
        const server = await startServer({ wardd, token: TOKEN, socketPath: tmpSocketPath() });
        try {
            const keys = newWallet();
            const a = new FakeDevice(keys, { wm: false });
            a.enqueue('alice', 'v1');
            // the store named: a firmware without a WM answers no WardSync
            const flushed = relay(a, server.socketPath, { op: 'flush', wardId: toHex(a.wardId) });
            await expect(flushed.run()).resolves.toMatchObject({ counter: 1, published: 1 });
            expect(flushed.relayCall.mock.calls.map(([name]) => name)).toContain('WardCatchUp');

            const b = new FakeDevice(keys, { wm: false });
            const synced = relay(b, server.socketPath, { op: 'sync', wardId: toHex(b.wardId) });
            await expect(synced.run()).resolves.toMatchObject({ counter: 1, how: 'catchUp' });
            expect(synced.relayCall.mock.calls.map(([name]) => name)).toEqual([
                'WardCatchUp',
                'WardChainLinkAck',
            ]);
            expect(b.head.counter).toBe(1);
        } finally {
            await server.close();
        }
    });
});

describe('createWarddProvider against wardd', () => {
    it('applies a write and, asked to, syncs the device in the same call', async () => {
        const wardd = await Wardd.create({ dataDir: null, memory: true });
        const server = await startServer({ wardd, token: TOKEN, socketPath: tmpSocketPath() });
        const url = server.socketPath;
        const device = new FakeDevice();
        await relay(device, url, { op: 'sync' }).run();
        device.enqueue('alice', 'bc1q-alice');

        const client = await WarddClient.connect({ socket: url, token: TOKEN });
        try {
            await client.call('openStore', { wardId: toHex(device.wardId) });
            // the device forms the change, its pulls answered from wardd's replica
            let reply = await device.call({ name: 'WardFlushQueue', message: {} });
            while (reply.name === 'WardEntryRequest') {
                const ack = await client.call('serveEntry', { request: reply.message });
                reply = await device.call({ name: 'WardEntryAck', message: ack });
            }
            expect(reply.name).toBe('WardLeafAck');

            const out = await client.call(
                'applyResult',
                { ...(reply.message as Record<string, unknown>), sync: true },
                m => device.call(m),
            );
            // published, then the device adopted it in the same call
            expect(out).toMatchObject({ published: true, counter: 1, synced: { counter: 1 } });
            expect(device.head.counter).toBe(1);
            expect(device.online).toBe(true);
        } finally {
            client.close();
            await server.close();
        }
    });

    it("answers a device's pulls from wardd's replica", async () => {
        const wardd = await Wardd.create({ dataDir: null, memory: true });
        const server = await startServer({ wardd, token: TOKEN, socketPath: tmpSocketPath() });
        const url = server.socketPath;
        const device = new FakeDevice();
        device.enqueue('alice', 'bc1q-alice');
        await relay(device, url, { op: 'flush' }).run();

        const provider = createWarddProvider({ socket: url, token: TOKEN });
        try {
            await provider.openStore({ wardId: toHex(device.wardId) });
            // the device asks for a second change's path; wardd proves its absence from the replica
            device.enqueue('bob', 'bc1q-bob');
            const ack = await provider.serveEntry({ entry_key: toHex(device.queue[0]!.entryKey) });
            expect(ack.proof ?? []).toEqual([]); // empty and absent are one thing on the wire
            expect(ack.witness_entry_key).toBeDefined();
        } finally {
            // a failed assertion must not leave the socket open, or the run never exits
            await provider.dispose?.();
            await server.close();
        }
    });
});

describe('the WARD owner Connect derives', () => {
    it("is the owner wardd's Evolu stores the wallet under", async () => {
        const { randomBytes } = await import('crypto');
        const { wardOwner } = await import('./evoluBackend');
        for (let i = 0; i < 8; i++) {
            const secret = new Uint8Array(randomBytes(32));

            expect(deriveWardOwnerId(toHex(secret))).toBe(wardOwner(secret).id);
            expect(deriveWardOwnerId(toHex(secret))).toBe(wardOwnerId(toHex(secret)));
        }
    });
});
