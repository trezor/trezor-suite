/**
 * The relay over a real socket: the two gates (a socket only the user can reach, the token), and a
 * whole conversation relayed by a client loop shaped like the one every binding implements.
 */
import { randomBytes } from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';

import {
    RELAY_PROOF_CLIENT,
    RELAY_PROOF_WARDD,
    RELAY_PROTOCOL_VERSION,
    type WarddFrame,
    relayProof,
    toBytes,
    toHex,
} from '@trezor/ward-core';

import { startServer } from '../server';
import { Wardd } from '../service';
import { FakeDevice } from './fakeDevice';
import { LineClient, tmpSocketPath } from './lineClient';

const TOKEN = 'test-token';

const open = (socketPath: string) => LineClient.open(socketPath);

/** A binding's conversation loop: answer every deviceCall from `device`, return the outcome. */
const call = (
    ws: LineClient,
    id: number,
    method: string,
    params: object = {},
    device?: Pick<FakeDevice, 'call'>,
): Promise<WarddFrame> =>
    new Promise(resolve => {
        const onMessage = async (data: unknown) => {
            const frame = JSON.parse(String(data)) as WarddFrame;
            if (frame.id !== id) return;
            if ('deviceCall' in frame) {
                ws.send(JSON.stringify({ id, deviceReply: await device!.call(frame.deviceCall) }));

                return;
            }
            ws.off('message', onMessage);
            resolve(frame);
        };
        ws.on('message', onMessage);
        ws.send(JSON.stringify({ id, method, params }));
    });

/** The 3.0 handshake as a binding runs it: check wardd's proof, then prove the token. */
const handshake = async (ws: LineClient, token = TOKEN): Promise<WarddFrame> => {
    const clientNonce = new Uint8Array(randomBytes(32));
    const hello = await call(ws, 1001, 'hello', {
        version: RELAY_PROTOCOL_VERSION,
        nonce: toHex(clientNonce),
    });
    if (!('result' in hello)) return hello;
    const warddNonce = toBytes(hello.result.nonce as string);
    expect(hello.result.proof).toBe(
        toHex(relayProof(TOKEN, RELAY_PROOF_WARDD, clientNonce, warddNonce)),
    );

    return call(ws, 1002, 'auth', {
        proof: toHex(relayProof(token, RELAY_PROOF_CLIENT, clientNonce, warddNonce)),
    });
};

describe('the wardd socket', () => {
    let server: Awaited<ReturnType<typeof startServer>>;

    beforeAll(async () => {
        const wardd = await Wardd.create({ dataDir: null, memory: true });
        server = await startServer({ wardd, token: TOKEN, socketPath: tmpSocketPath() });
    });
    afterAll(() => server.close());

    it('listens on a socket only its user can use', async () => {
        if (process.platform === 'win32') return;
        expect((await fs.stat(server.socketPath)).mode & 0o777).toBe(0o600);
        expect((await fs.stat(path.dirname(server.socketPath))).mode & 0o077).toBe(0);
    });

    it('refuses a socket in a directory others can enter', async () => {
        if (process.platform === 'win32') return;
        const socketPath = tmpSocketPath();
        await fs.chmod(path.dirname(socketPath), 0o755);
        const wardd = await Wardd.create({ dataDir: null, memory: true });
        await expect(startServer({ wardd, token: TOKEN, socketPath })).rejects.toThrow(
            'open to other users',
        );
    });

    it('refuses to take over a live socket, and clears a stale one', async () => {
        if (process.platform === 'win32') return;
        const wardd = await Wardd.create({ dataDir: null, memory: true });
        await expect(
            startServer({ wardd, token: TOKEN, socketPath: server.socketPath }),
        ).rejects.toThrow('another wardd');
        // a crashed wardd leaves its socket file behind: listen in a child and kill it hard
        const socketPath = tmpSocketPath();
        const { spawn } = await import('child_process');
        const child = spawn(process.execPath, [
            '-e',
            `require('net').createServer().listen(${JSON.stringify(socketPath)}, () => console.log('up'))`,
        ]);
        await new Promise<void>(resolve => child.stdout.once('data', () => resolve()));
        const exited = new Promise(resolve => child.once('exit', resolve));
        child.kill('SIGKILL');
        await exited;
        expect((await fs.lstat(socketPath)).isSocket()).toBe(true);
        const second = await startServer({ wardd, token: TOKEN, socketPath });
        await second.close();
    });

    it('refuses everything before the handshake, and closes on a wrong token', async () => {
        const ws = await open(server.socketPath);
        expect(await call(ws, 1, 'status')).toMatchObject({ error: { code: 'unauthorised' } });
        const closed = new Promise(resolve => ws.once('close', resolve));
        expect(await handshake(ws, 'nope')).toMatchObject({ error: { code: 'unauthorised' } });
        await closed;
    });

    it('proves the token without ever receiving it, and refuses a 2.x token hello', async () => {
        const ws = await open(server.socketPath);
        const closed = new Promise(resolve => ws.once('close', resolve));
        expect(await call(ws, 1, 'hello', { version: '2.0', token: TOKEN })).toMatchObject({
            error: { code: 'version_mismatch' },
        });
        await closed;
        const ws2 = await open(server.socketPath);
        expect(
            await call(ws2, 1, 'hello', { version: RELAY_PROTOCOL_VERSION, token: TOKEN }),
        ).toMatchObject({ error: { code: 'unauthorised' } });
        ws2.close();
    });

    it('refuses auth without a hello, and a second hello', async () => {
        const ws = await open(server.socketPath);
        expect(await call(ws, 1, 'auth', { proof: '00'.repeat(32) })).toMatchObject({
            error: { code: 'unauthorised' },
        });
        const ws2 = await open(server.socketPath);
        expect(await handshake(ws2)).toMatchObject({ result: {} });
        expect(
            await call(ws2, 3, 'hello', {
                version: RELAY_PROTOCOL_VERSION,
                nonce: '00'.repeat(32),
            }),
        ).toMatchObject({ error: { code: 'unauthorised' } });
    });

    it('refuses another major version', async () => {
        const ws = await open(server.socketPath);
        expect(
            await call(ws, 1, 'hello', { version: '1.0', nonce: '00'.repeat(32) }),
        ).toMatchObject({
            error: { code: 'version_mismatch' },
        });
        ws.close();
    });

    it('wants a store before a wallet call', async () => {
        const ws = await open(server.socketPath);
        await handshake(ws);
        expect(await call(ws, 2, 'status')).toMatchObject({ error: { code: 'no_store' } });
        ws.close();
    });

    it('accepts a WARD owner credential and rejects the legacy parent field', async () => {
        const ws = await open(server.socketPath);
        const wardId = toHex(new FakeDevice().wardId);
        await handshake(ws);
        expect(
            await call(ws, 2, 'openStore', { wardId, evoluNode: '00'.repeat(64) }),
        ).toMatchObject({
            error: { code: 'bad_request' },
        });
        expect(
            await call(ws, 3, 'openStore', { wardId, wardOwnerSecret: '00'.repeat(32) }),
        ).toMatchObject({
            result: { counter: 0 },
        });
        ws.close();
    });

    it('asks the device for its own wallet when openStore names none', async () => {
        const device = new FakeDevice();
        const seen: string[] = [];
        const ws = await open(server.socketPath);
        await handshake(ws);
        const relayed = {
            call: (message: Parameters<FakeDevice['call']>[0]) => {
                seen.push(message.name);

                return device.call(message);
            },
        };
        expect(await call(ws, 2, 'openStore', {}, relayed)).toMatchObject({
            result: { counter: 0 },
        });
        expect(seen).toEqual(['WardSync']);
        // the store it opened is the device's: a flush through it publishes the device's head
        device.enqueue('alice', 'bc1q-alice');
        expect(await call(ws, 3, 'flush', { maxBatch: 8 }, device)).toMatchObject({
            result: { counter: 1, root: toHex(device.head.root) },
        });
        ws.close();
    });

    it('reports a device that refuses the wallet lookup as a device failure', async () => {
        const ws = await open(server.socketPath);
        await handshake(ws);
        const refusing = {
            call: () => Promise.resolve({ name: 'Failure', message: { message: 'WARD is off' } }),
        };
        expect(await call(ws, 2, 'openStore', {}, refusing)).toMatchObject({
            error: { code: 'device_failure', message: 'WARD is off' },
        });
        expect(await call(ws, 3, 'status')).toMatchObject({ error: { code: 'no_store' } });
        ws.close();
    });

    it('relays a whole flush, pulls included, through the client', async () => {
        const device = new FakeDevice();
        const ws = await open(server.socketPath);
        expect(await handshake(ws)).toMatchObject({ result: {} });
        await call(ws, 2, 'openStore', { wardId: toHex(device.wardId) });
        device.enqueue('alice', 'bc1q-alice');
        device.enqueue('bob', 'bc1q-bob');
        expect(await call(ws, 3, 'flush', { maxBatch: 8 }, device)).toMatchObject({
            result: { counter: 2, published: 1, remaining: 0, root: toHex(device.head.root) },
        });
        expect(await call(ws, 4, 'status')).toMatchObject({
            result: { counter: 2, wmCounter: 2 },
        });
        ws.close();
    });

    it('logs the head an adoption reports, also after the links the device pulled', async () => {
        const lines: string[] = [];
        const logged = await startServer({
            wardd: await Wardd.create({ dataDir: null, memory: true }),
            token: TOKEN,
            socketPath: tmpSocketPath(),
            log: line => lines.push(line),
        });
        const device = new FakeDevice();
        const ws = await open(logged.socketPath);
        expect(await handshake(ws)).toMatchObject({ result: {} });
        await call(ws, 2, 'openStore', { wardId: toHex(device.wardId) });
        device.enqueue('alice', 'bc1q-alice');
        expect(await call(ws, 3, 'flush', { maxBatch: 8 }, device)).toMatchObject({
            result: { counter: 1 },
        });
        ws.close();
        await logged.close();
        // the adoption followed the device's pulls: its reply came after a WardChainLinkAck
        expect(lines.some(l => l.endsWith(' -> WardChainLinkAck'))).toBe(true);
        const adopted = lines.filter(l => / <- WardAdoptAck\b/.test(l));
        for (const line of adopted) expect(line).toMatch(/ <- WardAdoptAck counter=\d+ root=/);
        expect(adopted.some(l => / <- WardAdoptAck counter=1 root=[0-9a-f]{12}…$/.test(l))).toBe(
            true,
        );
    });

    it('refuses the ADVERSARIAL TEST methods unless started with --adversarial-tests', async () => {
        const device = new FakeDevice();
        const ws = await open(server.socketPath);
        await handshake(ws);
        await call(ws, 2, 'openStore', { wardId: toHex(device.wardId) });
        for (const method of ['adversarialCatchUpToOlderHead', 'adversarialServeEntry']) {
            expect(await call(ws, 3, method, { counter: 0 }, device)).toMatchObject({
                error: {
                    code: 'bad_request',
                    message: expect.stringContaining('--adversarial-tests'),
                },
            });
        }
        ws.close();
    });
});

describe('a wardd with --adversarial-tests', () => {
    it('serves an older state on request, and the device refuses it', async () => {
        const wardd = await Wardd.create({ dataDir: null, memory: true });
        const server = await startServer({
            wardd,
            token: TOKEN,
            socketPath: tmpSocketPath(),
            adversarialTests: true,
        });
        try {
            const device = new FakeDevice();
            const ws = await open(server.socketPath);
            await handshake(ws);
            await call(ws, 2, 'openStore', { wardId: toHex(device.wardId) });
            device.enqueue('alice', 'v1');
            device.enqueue('bob', 'v2');
            await call(ws, 3, 'flush', {}, device);
            const head = toHex(device.head.root);

            // a pull answered from the tree at #1: a proof against another root than the head's
            const current = await call(ws, 4, 'serveEntry', {
                request: { entry_key: toHex(device.queue[0]?.entryKey ?? new Uint8Array(32)) },
            });
            const older = await call(ws, 5, 'adversarialServeEntry', {
                request: { entry_key: toHex(new Uint8Array(32)) },
                counter: 1,
            });
            expect('result' in older).toBe(true);
            expect(older).not.toEqual(current);

            // an older head offered to catch up to: the device refuses
            expect(
                await call(ws, 6, 'adversarialCatchUpToOlderHead', { counter: 1 }, device),
            ).toMatchObject({ error: { code: 'device_failure' } });
            expect(toHex(device.head.root)).toBe(head);
            ws.close();
        } finally {
            await server.close();
        }
    });
});

it('releases the wallet after a device reply deadline and lets another client finish', async () => {
    const wardd = await Wardd.create({ dataDir: null, memory: true });
    const server = await startServer({
        wardd,
        token: TOKEN,
        socketPath: tmpSocketPath(),
        deviceReplyTimeoutMs: 250,
    });
    try {
        const device = new FakeDevice();
        const stalled = await open(server.socketPath);
        const ready = await open(server.socketPath);
        for (const ws of [stalled, ready]) {
            await handshake(ws);
            await call(ws, 2, 'openStore', { wardId: toHex(device.wardId) });
        }

        let called = () => {};
        const started = new Promise<void>(resolve => (called = resolve));
        const closed = new Promise(resolve => stalled.once('close', resolve));
        const interrupted = call(
            stalled,
            3,
            'sync',
            {},
            {
                call: () => {
                    called();

                    return new Promise(() => {});
                },
            },
        );
        await started;
        device.enqueue('alice', 'bc1q-alice');
        const next = call(ready, 3, 'flush', {}, device);
        await expect(interrupted).resolves.toMatchObject({
            error: { code: 'device_failure', message: expect.stringContaining('timed out') },
        });
        await closed;
        await expect(next).resolves.toMatchObject({ result: { counter: 1, published: 1 } });
    } finally {
        await server.close();
    }
});

describe('the wardd socket under hostile input', () => {
    type Server = Awaited<ReturnType<typeof startServer>>;

    const serve = async (opts: { handshakeTimeoutMs?: number; maxConnections?: number } = {}) =>
        startServer({
            wardd: await Wardd.create({ dataDir: null, memory: true }),
            token: TOKEN,
            socketPath: tmpSocketPath(),
            ...opts,
        });

    /** Sends one raw line; resolves with the next frame and whether the connection then closed. */
    const exchange = (ws: LineClient, line: string) =>
        new Promise<{ frame: WarddFrame; isClosed: Promise<boolean> }>(resolve => {
            const isClosed = new Promise<boolean>(done => {
                ws.once('close', () => done(true));
                setTimeout(() => done(false), 1_500).unref();
            });
            ws.once('message', data => resolve({ frame: JSON.parse(String(data)), isClosed }));
            ws.send(line);
        });

    /** Whether the server still pairs a fresh client. */
    const isServing = async (server: Server) => {
        const ws = await open(server.socketPath);
        const auth = await handshake(ws);
        ws.close();

        return 'result' in auth;
    };

    let server: Server;
    beforeEach(async () => {
        server = await serve();
    });
    afterEach(() => server.close());

    it.each([
        ['a method that is not a string', '{"id":1,"method":{"toString":1}}'],
        ['an id that is not a positive integer', '{"id":1.5,"method":"hello"}'],
        ['params that are not an object', '{"id":1,"method":"hello","params":[1]}'],
        ['a frame that is not an object', '[1,2,3]'],
        ['a line that is not JSON', 'x'],
    ])('closes a connection that sends %s, and keeps serving', async (_what, line) => {
        const ws = await open(server.socketPath);
        const { frame, isClosed } = await exchange(ws, line);

        expect(frame).toMatchObject({ id: 0, error: { code: 'bad_request' } });
        expect(await isClosed).toBe(true);
        expect(await isServing(server)).toBe(true);
    });

    it('survives params of the wrong shape after the handshake', async () => {
        const ws = await open(server.socketPath);
        await handshake(ws);
        const odd = {
            request: { entry_key: { toString: 1 } },
            staged: { length: { toString: 1 } },
        };

        expect(await call(ws, 7, 'serveEntry', odd)).toMatchObject({
            error: { code: 'no_store' },
        });
        expect(await call(ws, 8, 'status')).toMatchObject({ error: { code: 'no_store' } });
        ws.close();
    });

    it.each([
        ['null', '{"id":2,"deviceReply":null}'],
        ['a name that is not a string', '{"id":2,"deviceReply":{"name":{"toString":1}}}'],
        [
            'a message that is not an object',
            '{"id":2,"deviceReply":{"name":"WardSyncAck","message":"x"}}',
        ],
    ])('closes on a device reply that is %s, and keeps serving', async (_what, line) => {
        const ws = await open(server.socketPath);
        await handshake(ws);
        // openStore without a wardId asks the device for it: wardd waits for the reply to #2
        const asked = new Promise(resolve => ws.once('message', resolve));
        ws.send(JSON.stringify({ id: 2, method: 'openStore', params: {} }));
        expect(JSON.parse(String(await asked))).toMatchObject({ id: 2, deviceCall: {} });

        const { frame, isClosed } = await exchange(ws, line);

        expect(frame).toMatchObject({ error: { code: 'bad_request' } });
        expect(await isClosed).toBe(true);
        expect(await isServing(server)).toBe(true);
    });

    it('closes on a device reply nothing waits for', async () => {
        const ws = await open(server.socketPath);
        await handshake(ws);
        const reply = '{"id":9,"deviceReply":{"name":"WardSyncAck","message":{}}}';
        const { frame, isClosed } = await exchange(ws, reply);

        expect(frame).toMatchObject({ id: 9, error: { code: 'bad_request' } });
        expect(await isClosed).toBe(true);
    });

    it('answers a reused call id, then closes', async () => {
        const ws = await open(server.socketPath);
        await handshake(ws);
        const asked = new Promise(resolve => ws.once('message', resolve));
        ws.send(JSON.stringify({ id: 3, method: 'openStore', params: {} }));
        await asked;

        const { frame, isClosed } = await exchange(ws, '{"id":3,"method":"status"}');

        expect(frame).toMatchObject({ id: 3, error: { code: 'bad_request' } });
        expect(await isClosed).toBe(true);
    });

    it('closes after a few calls made before the handshake', async () => {
        const ws = await open(server.socketPath);
        const closed = new Promise(resolve => ws.once('close', resolve));
        for (const id of [1, 2, 3]) {
            expect(await call(ws, id, 'status')).toMatchObject({
                error: { code: 'unauthorised' },
            });
        }
        await closed;
    });

    it('closes a connection whose line grows past a few KiB before the handshake', async () => {
        const ws = await open(server.socketPath);
        const refused = new Promise(resolve => ws.once('message', resolve));
        const closed = new Promise(resolve => ws.once('close', resolve));
        ws.sendRaw('x'.repeat(5_000));

        expect(JSON.parse(String(await refused))).toMatchObject({
            error: { code: 'bad_request', message: 'frame too long' },
        });
        await closed;
    });

    it('disconnects a client that does not prove the token in time', async () => {
        const quick = await serve({ handshakeTimeoutMs: 200 });
        try {
            const ws = await open(quick.socketPath);
            const refused = new Promise(resolve => ws.once('message', resolve));
            const closed = new Promise(resolve => ws.once('close', resolve));

            expect(JSON.parse(String(await refused))).toMatchObject({
                error: { code: 'unauthorised' },
            });
            await closed;
        } finally {
            await quick.close();
        }
    });

    it('serves a limited number of connections at once', async () => {
        const small = await serve({ maxConnections: 2 });
        try {
            const held = [await open(small.socketPath), await open(small.socketPath)];
            const third = await open(small.socketPath);
            await new Promise(resolve => third.once('close', resolve));
            held.forEach(ws => ws.close());
        } finally {
            await small.close();
        }
    });

    it('never takes over a socket it cannot probe', async () => {
        await fs.chmod(server.socketPath, 0o000);
        try {
            await expect(
                startServer({
                    wardd: await Wardd.create({ dataDir: null, memory: true }),
                    token: TOKEN,
                    socketPath: server.socketPath,
                }),
            ).rejects.toThrow(/cannot tell whether a wardd is listening|another wardd/);
        } finally {
            await fs.chmod(server.socketPath, 0o600);
        }
    });
});
