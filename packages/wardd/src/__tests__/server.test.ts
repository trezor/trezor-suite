import { randomBytes } from 'crypto';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { WebSocket } from 'ws';

import {
    RELAY_PROOF_CLIENT,
    RELAY_PROOF_WARDD,
    RELAY_PROTOCOL_VERSION,
    equalBytes,
    relayProof,
    toBytes,
    toHex,
    valueDigest,
    verifyMembership,
    verifyNonmembership,
} from '@trezor/ward-core';

import { startServer } from '../server';

const TOKEN = 'test-token';
const WARD_ID = 'ab'.repeat(32);
// a sealed part as the wire carries it: 0x01 || nonce || tag || ct, hex
const part = (body: string) => `01${'6e'.repeat(12)}${'74'.repeat(16)}${body}`;
const key = (b: number) => toHex(new Uint8Array(32).fill(b));
// stands in for the device's HMAC under K_auth: wardd stores it, only a device can check it
const mac = (b: number) => toHex(new Uint8Array(32).fill(0x80 + b));

class Client {
    private nextId = 1;
    private waiting = new Map<number, (frame: any) => void>();

    private constructor(private socket: WebSocket) {
        socket.on('message', data => {
            const frame = JSON.parse(data.toString());
            this.waiting.get(frame.id)?.(frame);
        });
    }

    static async open(port: number) {
        const socket = new WebSocket(`ws://127.0.0.1:${port}`);
        await new Promise((resolve, reject) => {
            socket.once('open', resolve);
            socket.once('error', reject);
        });

        return new Client(socket);
    }

    call(method: string, params: Record<string, unknown> = {}): Promise<any> {
        const id = this.nextId++;

        return new Promise((resolve, reject) => {
            this.waiting.set(id, frame =>
                frame.error
                    ? reject(Object.assign(new Error(frame.error.message), frame.error))
                    : resolve(frame.result),
            );
            this.socket.send(JSON.stringify({ id, method, params }));
        });
    }

    async handshake(token = TOKEN) {
        const clientNonce = new Uint8Array(randomBytes(32));
        const hello = await this.call('hello', {
            version: RELAY_PROTOCOL_VERSION,
            nonce: toHex(clientNonce),
        });
        const warddNonce = toBytes(hello.nonce);
        const expected = relayProof(TOKEN, RELAY_PROOF_WARDD, clientNonce, warddNonce);
        // wardd proves the token first: a client never answers an impostor
        if (!equalBytes(toBytes(hello.proof), expected)) throw new Error('wardd proof mismatch');
        await this.call('auth', {
            proof: toHex(relayProof(token, RELAY_PROOF_CLIENT, clientNonce, warddNonce)),
        });
    }

    close() {
        this.socket.close();
    }
}

describe('wardd entries', () => {
    let server: Awaited<ReturnType<typeof startServer>>;
    let dataDir: string;

    beforeEach(async () => {
        dataDir = mkdtempSync(join(tmpdir(), 'wardd-'));
        server = await startServer({ token: TOKEN, port: 0, dataDir });
    });
    afterEach(() => {
        server.close();
        rmSync(dataDir, { recursive: true, force: true });
    });

    it('refuses every call before the handshake, and a wrong token', async () => {
        const client = await Client.open(server.port);
        await expect(client.call('openStore', { wardId: WARD_ID })).rejects.toMatchObject({
            code: 'unauthorised',
        });
        await expect(client.handshake('wrong')).rejects.toMatchObject({ code: 'unauthorised' });
        client.close();
    });

    it('serves an empty store, stores a leaf, and proves it against the new root', async () => {
        const client = await Client.open(server.port);
        await client.handshake();
        expect(await client.call('openStore', { wardId: WARD_ID })).toMatchObject({ counter: 0 });

        const absent = await client.call('serveEntry', { request: { entry_key: key(1) } });
        expect(absent).toEqual({ proof: [] });

        const content = part('6c6162656c');
        const applied = await client.call('applyResult', {
            entry_key: key(1),
            sealed_identity: part('6964'),
            sealed_content: content,
            counter: 1,
            auth_commit: mac(1),
        });
        expect(applied.counter).toBe(1);

        const served = await client.call('serveEntry', { request: { entry_key: key(1) } });
        expect(served.sealed_content).toBe(content);
        expect(
            verifyMembership(
                toBytes(key(1)),
                valueDigest(content),
                served.proof.map(toBytes),
                toBytes(applied.root),
            ),
        ).toBe(true);

        const other = await client.call('serveEntry', { request: { entry_key: key(2) } });
        expect(
            verifyNonmembership(
                toBytes(key(2)),
                toBytes(other.witness_entry_key),
                toBytes(other.witness_commit),
                other.proof.map(toBytes),
                toBytes(applied.root),
            ),
        ).toBe(true);
        client.close();
    });

    it('removes a deleted leaf and refuses a write it did not see the base of', async () => {
        const client = await Client.open(server.port);
        await client.handshake();
        await client.call('openStore', { wardId: WARD_ID });
        const leaf = { sealed_identity: part('6964'), sealed_content: part('01') };
        await client.call('applyResult', {
            entry_key: key(1),
            ...leaf,
            counter: 1,
            auth_commit: mac(1),
        });
        await expect(
            client.call('applyResult', {
                entry_key: key(2),
                ...leaf,
                counter: 3,
                auth_commit: mac(3),
            }),
        ).rejects.toMatchObject({ code: 'bad_request' });
        // a write that is not an authorised transition is not stored
        await expect(
            client.call('applyResult', { entry_key: key(2), ...leaf, counter: 2 }),
        ).rejects.toMatchObject({ code: 'bad_request' });
        const deleted = await client.call('applyResult', {
            entry_key: key(1),
            counter: 2,
            auth_commit: mac(2),
        });
        expect(deleted.counter).toBe(2);
        expect(await client.call('serveEntry', { request: { entry_key: key(1) } })).toEqual({
            proof: [],
        });
        client.close();
    });

    it('serves the same tree after a restart, from its data directory', async () => {
        const client = await Client.open(server.port);
        await client.handshake();
        await client.call('openStore', { wardId: WARD_ID });
        const written = await client.call('applyResult', {
            entry_key: key(7),
            sealed_identity: part('6964'),
            sealed_content: part('07'),
            counter: 1,
            auth_commit: mac(1),
        });
        client.close();
        server.close();

        server = await startServer({ token: TOKEN, port: 0, dataDir });
        const again = await Client.open(server.port);
        await again.handshake();
        const opened = await again.call('openStore', { wardId: WARD_ID });
        expect(opened).toEqual({ counter: 1, root: written.root });
        // ...and the same chain: the link into #1 survived the restart
        const { links } = await again.call('serveChain', { to_counter: 1, to_root: written.root });
        expect(links).toEqual([
            { from_counter: 0, to_counter: 1, to_root: written.root, auth_commit: mac(1) },
        ]);
        again.close();
    });

    it('serves the recorded transitions back from a head, newest first', async () => {
        const client = await Client.open(server.port);
        await client.handshake();
        await client.call('openStore', { wardId: WARD_ID });
        const roots: string[] = [];
        for (const n of [1, 2, 3]) {
            const applied = await client.call('applyResult', {
                entry_key: key(n),
                sealed_identity: part('6964'),
                sealed_content: part(`0${n}`),
                counter: n,
                auth_commit: mac(n),
            });
            roots.push(applied.root);
        }
        const { links } = await client.call('serveChain', { to_counter: 3, to_root: roots[2] });
        expect(links.map((l: any) => [l.from_counter, l.to_counter, l.auth_commit])).toEqual([
            [2, 3, mac(3)],
            [1, 2, mac(2)],
            [0, 1, mac(1)],
        ]);
        expect(links[0].from_root).toBe(roots[1]);
        // a state the store never reached has no links
        expect(await client.call('serveChain', { to_counter: 3, to_root: key(9) })).toEqual({
            links: [],
        });
        client.close();
    });
});
