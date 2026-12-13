// The relay over a real socket, driven by a client loop shaped like every binding's, and the
// wallet's store behind it.
import { randomBytes } from 'crypto';
import { promises as fs, mkdtempSync, rmSync } from 'fs';
import os from 'os';
import path from 'path';

import {
    RELAY_PROOF_CLIENT,
    RELAY_PROOF_WARDD,
    RELAY_PROTOCOL_VERSION,
    type RelayMessage,
    type WarddFrame,
    relayProof,
    toBytes,
    toHex,
    valueDigest,
    verifyMembership,
    verifyNonmembership,
} from '@trezor/ward-core';

import { startServer } from './server';
import { Wardd } from './service';
import { LineClient, tmpSocketPath } from '../mocks/mockLineClient';

const TOKEN = 'test-token';
const WARD_ID = 'ab'.repeat(32);
// A sealed part as the wire carries it: 0x01 || nonce || tag || ct, in hex.
const part = (body: string) => `01${'6e'.repeat(12)}${'74'.repeat(16)}${body}`;
const key = (b: number) => toHex(new Uint8Array(32).fill(b));
// Stands in for the device's HMAC under K_auth: wardd stores it, only a device can check it.
const mac = (b: number) => toHex(new Uint8Array(32).fill(0x80 + b));

interface RelayedDevice {
    call(message: RelayMessage): Promise<RelayMessage>;
}

// A device that knows only its wallet: what `openStore` without a wardId asks it.
const walletDevice = (seen: string[] = []): RelayedDevice => ({
    call: message => {
        seen.push(message.name);

        return Promise.resolve({ name: 'WardSyncAck', message: { counter: 0, ward_id: WARD_ID } });
    },
});

const open = (socketPath: string) => LineClient.open(socketPath);

// A binding's conversation loop: answers every deviceCall from `device`.
const call = (
    ws: LineClient,
    id: number,
    method: string,
    params: object = {},
    device?: RelayedDevice,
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

// Checks wardd's proof, then proves the token.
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
        // A crashed wardd leaves its socket file behind: listen in a child and kill it hard.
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

    it('proves the token without ever receiving it, and refuses a hello that carries it', async () => {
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
            await call(ws, 1, 'hello', { version: '2.0', nonce: '00'.repeat(32) }),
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
        const wardId = WARD_ID;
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
        const seen: string[] = [];
        const ws = await open(server.socketPath);
        await handshake(ws);
        expect(await call(ws, 2, 'openStore', {}, walletDevice(seen))).toMatchObject({
            result: { counter: 0 },
        });
        expect(seen).toEqual(['WardSync']);
        expect(await call(ws, 3, 'status')).toMatchObject({ result: { counter: 0 } });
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
});

it('ends a conversation at the device reply deadline and lets another client finish', async () => {
    const wardd = await Wardd.create({ dataDir: null, memory: true });
    const server = await startServer({
        wardd,
        token: TOKEN,
        socketPath: tmpSocketPath(),
        deviceReplyTimeoutMs: 250,
    });
    try {
        const stalled = await open(server.socketPath);
        const ready = await open(server.socketPath);
        await handshake(stalled);
        await handshake(ready);
        const closed = new Promise(resolve => stalled.once('close', resolve));
        const interrupted = call(
            stalled,
            2,
            'openStore',
            {},
            { call: () => new Promise(() => {}) },
        );
        await expect(interrupted).resolves.toMatchObject({
            error: { code: 'device_failure', message: expect.stringContaining('timed out') },
        });
        await closed;
        await expect(call(ready, 2, 'openStore', {}, walletDevice())).resolves.toMatchObject({
            result: { counter: 0 },
        });
        ready.close();
    } finally {
        await server.close();
    }
});

describe('the wallet store, in Evolu', () => {
    // the WARD owner secret names the wallet's Evolu owner
    const owner = { wardId: WARD_ID, wardOwnerSecret: '11'.repeat(32) };
    let dataDir: string;
    let wardd: Wardd;
    let server: Awaited<ReturnType<typeof startServer>>;
    const start = async () => {
        wardd = await Wardd.create({ dataDir });

        return startServer({ wardd, token: TOKEN, socketPath: tmpSocketPath() });
    };
    const stop = async () => {
        await server.close();
        await wardd.close();
    };
    const opened = async () => {
        const ws = await open(server.socketPath);
        await handshake(ws);
        await call(ws, 2, 'openStore', owner);

        return ws;
    };
    const result = async (frame: Promise<WarddFrame>) => {
        const f = await frame;
        if (!('result' in f)) throw new Error(JSON.stringify(f));

        return f.result as Record<string, any>;
    };

    beforeEach(async () => {
        dataDir = mkdtempSync(path.join(os.tmpdir(), 'wardd-data-'));
        server = await start();
    });
    afterEach(async () => {
        await stop();
        rmSync(dataDir, { recursive: true, force: true });
    });

    it('serves an empty store, stores a leaf, and proves it against the new root', async () => {
        const ws = await opened();
        expect(await result(call(ws, 3, 'serveEntry', { request: { entry_key: key(1) } }))).toEqual(
            { proof: [] },
        );
        const content = part('6c6162656c');
        const applied = await result(
            call(ws, 4, 'applyResult', {
                entry_key: key(1),
                sealed_identity: part('6964'),
                sealed_content: content,
                counter: 1,
                auth_commit: mac(1),
            }),
        );
        expect(applied.counter).toBe(1);

        const served = await result(call(ws, 5, 'serveEntry', { request: { entry_key: key(1) } }));
        expect(served.sealed_content).toBe(content);
        expect(
            verifyMembership(
                toBytes(key(1)),
                valueDigest(content),
                served.proof.map(toBytes),
                toBytes(applied.root),
            ),
        ).toBe(true);

        const other = await result(call(ws, 6, 'serveEntry', { request: { entry_key: key(2) } }));
        expect(
            verifyNonmembership(
                toBytes(key(2)),
                toBytes(other.witness_entry_key),
                toBytes(other.witness_commit),
                other.proof.map(toBytes),
                toBytes(applied.root),
            ),
        ).toBe(true);
        ws.close();
    });

    it('removes a deleted leaf and refuses a write it did not see the base of', async () => {
        const ws = await opened();
        const leaf = { sealed_identity: part('6964'), sealed_content: part('01') };
        await result(
            call(ws, 3, 'applyResult', {
                entry_key: key(1),
                ...leaf,
                counter: 1,
                auth_commit: mac(1),
            }),
        );
        expect(
            await call(ws, 4, 'applyResult', {
                entry_key: key(2),
                ...leaf,
                counter: 3,
                auth_commit: mac(3),
            }),
        ).toMatchObject({ error: { code: 'bad_request' } });
        // A write that is not an authorised transition is not stored.
        expect(
            await call(ws, 5, 'applyResult', { entry_key: key(2), ...leaf, counter: 2 }),
        ).toMatchObject({ error: { code: 'bad_request' } });
        const deleted = await result(
            call(ws, 6, 'applyResult', { entry_key: key(1), counter: 2, auth_commit: mac(2) }),
        );
        expect(deleted.counter).toBe(2);
        expect(await result(call(ws, 7, 'serveEntry', { request: { entry_key: key(1) } }))).toEqual(
            { proof: [] },
        );
        ws.close();
    });

    it('serves the same tree and chain after a restart, from its data directory', async () => {
        const ws = await opened();
        const written = await result(
            call(ws, 3, 'applyResult', {
                entry_key: key(7),
                sealed_identity: part('6964'),
                sealed_content: part('07'),
                counter: 1,
                auth_commit: mac(1),
            }),
        );
        ws.close();
        await stop();

        server = await start();
        const again = await open(server.socketPath);
        await handshake(again);
        expect(await result(call(again, 2, 'openStore', owner))).toEqual({
            counter: 1,
            root: written.root,
        });
        const { links } = await result(
            call(again, 3, 'serveChain', { to_counter: 1, to_root: written.root }),
        );
        expect(links).toEqual([
            { from_counter: 0, to_counter: 1, to_root: written.root, auth_commit: mac(1) },
        ]);
        again.close();
    });

    it('serves the recorded transitions back from a head, newest first', async () => {
        const ws = await opened();
        const roots: string[] = [];
        for (const n of [1, 2, 3]) {
            const applied = await result(
                call(ws, 10 + n, 'applyResult', {
                    entry_key: key(n),
                    sealed_identity: part('6964'),
                    sealed_content: part(`0${n}`),
                    counter: n,
                    auth_commit: mac(n),
                }),
            );
            roots.push(applied.root);
        }
        const { links } = await result(
            call(ws, 20, 'serveChain', { to_counter: 3, to_root: roots[2] }),
        );
        expect(links.map((l: any) => [l.from_counter, l.to_counter, l.auth_commit])).toEqual([
            [2, 3, mac(3)],
            [1, 2, mac(2)],
            [0, 1, mac(1)],
        ]);
        expect(links[0].from_root).toBe(roots[1]);
        // A state the store never reached has no links.
        expect(
            await result(call(ws, 21, 'serveChain', { to_counter: 3, to_root: key(9) })),
        ).toEqual({ links: [] });
        ws.close();
    });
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

    // Resolves with the next frame and whether the connection then closed.
    const exchange = (ws: LineClient, line: string) =>
        new Promise<{ frame: WarddFrame; isClosed: Promise<boolean> }>(resolve => {
            const isClosed = new Promise<boolean>(done => {
                ws.once('close', () => done(true));
                setTimeout(() => done(false), 1_500).unref();
            });
            ws.once('message', data => resolve({ frame: JSON.parse(String(data)), isClosed }));
            ws.send(line);
        });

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
        // openStore without a wardId asks the device for it: wardd waits for the reply to #2.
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
