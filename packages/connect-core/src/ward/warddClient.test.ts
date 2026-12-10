import { hmac } from '@noble/hashes/hmac.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes, randomBytes } from '@noble/hashes/utils.js';
import { mkdtempSync } from 'fs';
import net from 'net';
import os from 'os';
import path from 'path';

import { createWarddProvider } from './createWarddProvider';
import { WarddClient, WarddError, stripAbsent } from './warddClient';

const proof = (token: string, tag: string, cn: Uint8Array, sn: Uint8Array) =>
    hmac(
        sha256,
        new TextEncoder().encode(token),
        new Uint8Array([...new TextEncoder().encode(tag), ...cn, ...sn]),
    );

// A SCRIPTED wardd: enough of the relay contract to see what the client sends, and to run a
// conversation whose every deviceCall must be answered before the result arrives. It holds the
// token 'good'; `impostor` answers hello without knowing it.
const startWardd = async ({ impostor = false } = {}) => {
    const received: any[] = [];
    const socketPath = path.join(mkdtempSync(path.join(os.tmpdir(), 'wardd-')), 'wardd.sock');
    const sockets = new Set<net.Socket>();
    const server = net.createServer();
    await new Promise<void>(resolve => server.listen(socketPath, () => resolve()));
    server.on('connection', socket => {
        sockets.add(socket);
        socket.on('close', () => sockets.delete(socket));
        const send = (frame: object) => socket.write(`${JSON.stringify(frame)}\n`);
        let awaiting: ((reply: any) => void) | undefined;
        let expected = '';
        const device = (id: number, deviceCall: object) =>
            new Promise<any>(resolve => {
                awaiting = resolve;
                send({ id, deviceCall });
            });
        let buffered = '';
        const lines: string[] = [];
        socket.setEncoding('utf8');
        socket.on('data', (chunk: string) => {
            buffered += chunk;
            let end = buffered.indexOf('\n');
            while (end >= 0) {
                lines.push(buffered.slice(0, end));
                buffered = buffered.slice(end + 1);
                end = buffered.indexOf('\n');
            }
            while (lines.length) onLine(lines.shift()!);
        });
        const onLine = async (line: string) => {
            const frame = JSON.parse(line);
            received.push(frame);
            if (frame.deviceReply) return awaiting?.(frame.deviceReply);
            const { id, method, params } = frame;
            if (method === 'hello') {
                const cn = hexToBytes(params.nonce);
                const sn = randomBytes(32);
                expected = bytesToHex(proof('good', 'WARD RELAY v3 client', cn, sn));
                const mine = impostor
                    ? randomBytes(32)
                    : proof('good', 'WARD RELAY v3 wardd', cn, sn);

                return send({
                    id,
                    result: { version: '4.0', nonce: bytesToHex(sn), proof: bytesToHex(mine) },
                });
            }
            if (method === 'auth') {
                return params.proof === expected
                    ? send({ id, result: {} })
                    : send({ id, error: { code: 'unauthorised', message: 'wrong pairing token' } });
            }
            if (method === 'sync') {
                const ack = await device(id, { name: 'WardSync', message: {} });
                const done = await device(id, {
                    name: 'WardVerifyChain',
                    message: { n: ack.message.n },
                });

                return send({ id, result: { counter: done.message.counter, how: 'verifyChain' } });
            }
            if (method === 'refused') {
                return send({ id, error: { code: 'wm_conflict', message: 'moved' } });
            }
            send({ id, result: { method, params } });
        };
    });

    return {
        socket: socketPath,
        received,
        close: () =>
            new Promise(resolve => {
                for (const client of sockets) client.destroy();
                server.close(resolve);
            }),
    };
};

describe('WarddClient', () => {
    let wardd: Awaited<ReturnType<typeof startWardd>>;
    beforeEach(async () => {
        wardd = await startWardd();
    });
    afterEach(() => wardd.close());

    it('never sends the token, and refuses to proceed on a wrong one', async () => {
        const client = await WarddClient.connect({ socket: wardd.socket, token: 'good' });
        expect(wardd.received.map(f => f.method)).toEqual(['hello', 'auth']);
        expect(JSON.stringify(wardd.received)).not.toContain('good');
        expect(wardd.received[0].params.version).toBe('4.0');
        client.close();
        // a wrong token fails wardd's proof before the client says anything more
        await expect(
            WarddClient.connect({ socket: wardd.socket, token: 'bad' }),
        ).rejects.toThrow('did not prove');
    });

    it('sends nothing after hello to a wardd that cannot prove the token', async () => {
        const impostor = await startWardd({ impostor: true });
        try {
            await expect(
                WarddClient.connect({ socket: impostor.socket, token: 'good' }),
            ).rejects.toThrow('did not prove');
            expect(impostor.received.map(f => f.method)).toEqual(['hello']);
        } finally {
            await impostor.close();
        }
    });

    it('says plainly when wardd is not running', async () => {
        await expect(
            WarddClient.connect({ socket: `${wardd.socket}.missing`, token: 'good' }),
        ).rejects.toThrow('not reachable');
    });

    it('runs a conversation: each deviceCall answered once, in order, then the result', async () => {
        const client = await WarddClient.connect({ socket: wardd.socket, token: 'good' });
        const seen: string[] = [];
        const result = await client.call('sync', {}, ({ name }) => {
            seen.push(name);

            return Promise.resolve(
                name === 'WardSync'
                    ? { name: 'WardSyncAck', message: { n: 7 } }
                    : { name: 'WardAdoptAck', message: { counter: 3 } },
            );
        });
        expect(seen).toEqual(['WardSync', 'WardVerifyChain']);
        expect(result).toEqual({ counter: 3, how: 'verifyChain' });
        client.close();
    });

    it('answers a deviceCall the device could not take with a Failure, never with silence', async () => {
        const client = await WarddClient.connect({ socket: wardd.socket, token: 'good' });
        // wardd decides what a Failure means; the client's part is that every call gets a reply
        await expect(
            client.call('sync', {}, () => Promise.reject(new Error('device gone'))),
        ).resolves.toMatchObject({ how: 'verifyChain' });
        expect(wardd.received.filter(f => f.deviceReply)).toEqual([
            { id: 3, deviceReply: { name: 'Failure', message: { message: 'device gone' } } },
            { id: 3, deviceReply: { name: 'Failure', message: { message: 'device gone' } } },
        ]);
        client.close();
    });

    it('fails a pending call when wardd goes away mid-conversation', async () => {
        const client = await WarddClient.connect({ socket: wardd.socket, token: 'good' });
        const pending = client.call('sync', {}, () => new Promise(() => {}));
        await new Promise(resolve => setTimeout(resolve, 50));
        await wardd.close();
        await expect(pending).rejects.toThrow('closed');
    });

    it("keeps wardd's error code", async () => {
        const client = await WarddClient.connect({ socket: wardd.socket, token: 'good' });
        const error = await client.call('refused').catch(e => e);
        expect(error).toBeInstanceOf(WarddError);
        expect(error.code).toBe('wm_conflict');
        client.close();
    });
});

describe('createWarddProvider', () => {
    let wardd: Awaited<ReturnType<typeof startWardd>>;
    beforeEach(async () => {
        wardd = await startWardd();
    });
    afterEach(() => wardd.close());

    it('sends only the WARD child when opening an Evolu replica', async () => {
        const provider = createWarddProvider({ socket: wardd.socket, token: 'good' });
        const evoluNode = Buffer.from(Array.from({ length: 64 }, (_, i) => i)).toString('hex');
        try {
            await provider.openStore({ wardId: 'ab'.repeat(32), evoluNode });
            expect(wardd.received.find(frame => frame.method === 'openStore').params).toEqual({
                wardId: 'ab'.repeat(32),
                wardOwnerSecret: 'fa46e3e20d89f32d8e70c6864f06407a79d036a7cf851d2fcfbb5228ffce42d3',
            });
        } finally {
            await provider.dispose?.();
        }
    });

    it('rebuilds the cumulative staged set a batched flush needs from one pull at a time', async () => {
        const provider = createWarddProvider({ socket: wardd.socket, token: 'good' });
        await provider.serveEntry({ entry_key: 'a1' });
        await provider.serveEntry({ entry_key: 'b2', staged: { entry_key: 'a1', commit: 'c1' } });
        await provider.serveEntry({ entry_key: 'c3', staged: { entry_key: 'b2', commit: 'c2' } });
        // a pull without `staged` is the start of the next conversation
        await provider.serveEntry({ entry_key: 'd4' });
        const staged = wardd.received
            .filter(f => f.method === 'serveEntry')
            .map(f => f.params.staged);
        expect(staged).toEqual([
            [],
            [['a1', 'c1']],
            [
                ['a1', 'c1'],
                ['b2', 'c2'],
            ],
            [],
        ]);
        await provider.dispose?.();
    });

    it('applies a result through wardd, nulls stripped', async () => {
        const provider = createWarddProvider({ socket: wardd.socket, token: 'good' });
        const out = await provider.applyResult({ counter: 1, content: null, auth_commit: 'aa' });
        expect(out).toEqual({ method: 'applyResult', params: { counter: 1, auth_commit: 'aa' } });
        await provider.dispose?.();
    });
});

describe('stripAbsent', () => {
    it('drops nulls, keeping falsy values', () => {
        expect(
            stripAbsent({ a: null, b: 0, c: { d: undefined, e: '' }, f: [{ g: null, h: false }] }),
        ).toEqual({ b: 0, c: { e: '' }, f: [{ h: false }] });
    });

    it("drops the decoder's empty submessages, so one leaf arm stays one arm", () => {
        // exactly what Connect's decoder makes of a sealed leaf with no identity
        const decoded = {
            entry_key: 'aa',
            identity: {},
            content: {
                encoding: 0,
                encrypted: { nonce: '01', tag: '02', ct: '03' },
                plaintext: {},
            },
            from_counter: null,
            leaves: [],
        };
        expect(stripAbsent(decoded)).toEqual({
            entry_key: 'aa',
            content: { encoding: 0, encrypted: { nonce: '01', tag: '02', ct: '03' } },
            leaves: [],
        });
    });

    it('keeps an empty top-level message, and empty lists -- the schemas require them', () => {
        expect(stripAbsent({})).toEqual({});
        expect(stripAbsent({ proof: [] })).toEqual({ proof: [] });
        expect(stripAbsent({ links: [{}] })).toEqual({ links: [{}] });
    });
});
