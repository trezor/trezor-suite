/**
 * A LOCAL STAND-IN FOR SUITE SYNC'S QUOTA MANAGER, for development and tests: the relay's admission
 * and quota decisions follow the production service (`trezor-suite-sync`), so that WARD meets the
 * same refusals it would meet there.
 *
 * WHAT MATCHES PRODUCTION.
 * - The relay admits an owner only while the Quota Manager holds a storage limit for it, and accepts
 *   a write only while the owner's stored bytes stay within that limit.
 * - `/challenge`, `/storage/ask` and `/storage/add` take and return what production does. A
 *   challenge is single-use and bound to its session, and `/storage/add` verifies the P-256
 *   signature over the same `EvoluAddSpaceToOwnerV1` message with SHA-256 ECDSA, and moves the
 *   bytes from the device's unspent quota to the owner.
 *
 * WHAT DOES NOT. Device registration: production registers a device from a signature its
 * authenticity certificate vouches for (`/storage/register`). Here a device is granted quota
 * directly (`grant`, or `--device-allowance` for every device that asks), because a test stack has
 * no genuine device. Limits live in memory, or in a JSON file when one is given.
 *
 * TEST CONTROL, which production has no counterpart of: `/dev/owner-limit` sets an owner's limit,
 * so a test can use up an owner's storage without writing tens of kilobytes first.
 */
import { createPublicKey, randomBytes, verify } from 'crypto';
import { promises as fs } from 'fs';
import http from 'http';

import { addSpaceToOwnerMessage } from '@trezor/ward-core';

const SPKI_P256_PREFIX = Buffer.from('3059301306072a8648ce3d020106082a8648ce3d030107034200', 'hex');

/** A device's raw uncompressed P-256 key as Node's verifier takes it. */
const p256Key = (publicKey: string) =>
    createPublicKey({
        key: Buffer.concat([SPKI_P256_PREFIX, Buffer.from(publicKey, 'hex')]),
        format: 'der',
        type: 'spki',
    });

/** How limits are kept on disk. */
interface StoredLimits {
    /** publicKey -> { total, unspent } */
    devices: Record<string, { totalSpace: number; unspentSpace: number }>;
    /** ownerId -> storage limit */
    owners: Record<string, number>;
}

const isByteCount = (value: unknown): value is number =>
    typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

/** An uncompressed P-256 public key, hex, as a device's delegated key is named. */
const isPublicKey = (value: unknown): value is string =>
    typeof value === 'string' && /^04[0-9a-f]{128}$/i.test(value);

/** An owner id as the signed message carries it: one length byte, so at most 255 bytes. */
const isOwnerId = (value: unknown): value is string =>
    typeof value === 'string' && value.length > 0 && new TextEncoder().encode(value).length <= 255;

const MAX_BODY_BYTES = 16 * 1024;
const MAX_CHALLENGES = 10_000;

export interface DevQuotaManagerOptions {
    /** grant this much to every device that asks for itself and is unknown; 0 grants nothing */
    deviceAllowance?: number;
    /** keep limits here across restarts */
    stateFile?: string;
    log?: (line: string) => void;
}

const CHALLENGE_TTL_MS = 5 * 60_000;

export class DevQuotaManager {
    private readonly devices = new Map<string, { totalSpace: number; unspentSpace: number }>();
    private readonly owners = new Map<string, number>();
    private readonly challenges = new Map<string, { challenge: string; at: number }>();
    // One save at a time, each through a file of its own: two at once would race on one file.
    private saving: Promise<void> = Promise.resolve();
    private saves = 0;

    private constructor(private readonly opts: DevQuotaManagerOptions) {}

    static async create(opts: DevQuotaManagerOptions = {}): Promise<DevQuotaManager> {
        const qm = new DevQuotaManager(opts);
        if (opts.stateFile) {
            try {
                const stored = JSON.parse(
                    await fs.readFile(opts.stateFile, 'utf8'),
                ) as StoredLimits;
                for (const [key, device] of Object.entries(stored.devices ?? {})) {
                    qm.devices.set(key, device);
                }
                for (const [owner, limit] of Object.entries(stored.owners ?? {})) {
                    qm.owners.set(owner, limit);
                }
            } catch (e) {
                if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
            }
        }

        return qm;
    }

    private save(): Promise<void> {
        const { stateFile } = this.opts;
        if (!stateFile) return Promise.resolve();
        const write = async () => {
            const stored: StoredLimits = {
                devices: Object.fromEntries(this.devices),
                owners: Object.fromEntries(this.owners),
            };
            const fresh = `${stateFile}.${process.pid}.${++this.saves}.tmp`;
            await fs.writeFile(fresh, JSON.stringify(stored));
            await fs.rename(fresh, stateFile);
        };
        this.saving = this.saving.then(write, write);

        return this.saving;
    }

    /** Give a device quota, as a successful registration would. */
    async grant(publicKey: string, size: number): Promise<void> {
        const device = this.devices.get(publicKey) ?? { totalSpace: 0, unspentSpace: 0 };
        this.devices.set(publicKey, {
            totalSpace: device.totalSpace + size,
            unspentSpace: device.unspentSpace + size,
        });
        await this.save();
    }

    /** Set an owner's limit directly (tests). */
    async setOwnerLimit(ownerId: string, limit: number | null): Promise<void> {
        if (limit === null) this.owners.delete(ownerId);
        else this.owners.set(ownerId, limit);
        await this.save();
    }

    ownerLimit(ownerId: string): number | null {
        return this.owners.get(ownerId) ?? null;
    }

    /** The relay's `isOwnerAllowed`: any registered storage limit. */
    isOwnerAllowed = (ownerId: string): boolean => this.ownerLimit(ownerId) !== null;

    /** The relay's `isOwnerWithinQuota`: `requiredBytes` already includes what is stored. */
    isOwnerWithinQuota = (ownerId: string, requiredBytes: number): boolean => {
        const limit = this.ownerLimit(ownerId);

        return limit !== null && limit >= requiredBytes;
    };

    /** One request; the status code and the JSON body to send. */
    async handle(
        route: string,
        body: Record<string, unknown>,
    ): Promise<{ status: number; body: Record<string, unknown> }> {
        if (route === '/challenge') {
            if (typeof body.sessionId !== 'string' || body.sessionId.length > 256) {
                return { status: 400, body: { error: 'sessionId' } };
            }
            const challenge = randomBytes(32).toString('hex');
            this.issue(body.sessionId, challenge);

            return { status: 200, body: { challenge } };
        }
        if (route === '/storage/ask') {
            if (typeof body.ownerId === 'string') {
                const limit = this.ownerLimit(body.ownerId);

                return limit === null
                    ? { status: 200, body: { status: 'NoQuota' } }
                    : { status: 200, body: { status: 'Allocated', totalSpace: limit } };
            }
            if (typeof body.publicKey === 'string') {
                if (
                    isPublicKey(body.publicKey) &&
                    !this.devices.has(body.publicKey) &&
                    this.opts.deviceAllowance
                ) {
                    await this.grant(body.publicKey, this.opts.deviceAllowance);
                    this.opts.log?.(`[qm] granted ${this.opts.deviceAllowance} B to a device`);
                }
                const device = this.devices.get(body.publicKey);

                return device
                    ? { status: 200, body: { status: 'Allocated', ...device } }
                    : { status: 200, body: { status: 'NoQuota' } };
            }

            return { status: 400, body: { error: 'Either ownerId or publicKey is required' } };
        }
        if (route === '/storage/add') return this.add(body);
        if (route === '/dev/owner-limit') {
            const { ownerId, limit } = body;
            if (!isOwnerId(ownerId) || (limit !== null && !isByteCount(limit))) {
                return { status: 400, body: { error: 'ownerId and limit (bytes, or null)' } };
            }
            await this.setOwnerLimit(ownerId, limit);
            this.opts.log?.(`[qm] TEST: owner ${ownerId} limit set to ${limit} B`);

            return { status: 200, body: { ownerId, limit } };
        }

        return { status: 404, body: { error: 'Not found' } };
    }

    private async add(body: Record<string, unknown>) {
        const { publicKey, ownerId, size, challenge, sessionId, proof } = body;
        // The signed message holds the size in 32 bits: a larger one would be checked against a
        // signature over a different amount.
        if (
            !isPublicKey(publicKey) ||
            !isOwnerId(ownerId) ||
            !isByteCount(size) ||
            size === 0 ||
            size > 0xffffffff ||
            typeof challenge !== 'string' ||
            !/^[0-9a-f]{64}$/i.test(challenge) ||
            typeof sessionId !== 'string' ||
            typeof proof !== 'string' ||
            !/^[0-9a-f]{128}$/i.test(proof)
        ) {
            return { status: 400, body: { error: 'invalid request' } };
        }
        // single use, whatever follows
        const issued = this.challenges.get(sessionId);
        this.challenges.delete(sessionId);
        if (issued?.challenge !== challenge || Date.now() - issued.at > CHALLENGE_TTL_MS) {
            return { status: 400, body: { error: 'ChallengeValidationFailed' } };
        }
        let valid: boolean;
        try {
            valid = verify(
                'sha256',
                addSpaceToOwnerMessage({ publicKey, ownerId, challenge, size }),
                { key: p256Key(publicKey), dsaEncoding: 'ieee-p1363' },
                Buffer.from(proof, 'hex'),
            );
        } catch {
            valid = false;
        }
        if (!valid) return { status: 400, body: { error: 'ProofValidationFailed' } };
        const device = this.devices.get(publicKey);
        if (!device || device.unspentSpace < size) {
            return { status: 400, body: { error: 'NoStorageAllowance' } };
        }
        device.unspentSpace -= size;
        const ownerTotalSpace = (this.owners.get(ownerId) ?? 0) + size;
        this.owners.set(ownerId, ownerTotalSpace);
        await this.save();
        this.opts.log?.(`[qm] ${size} B to owner ${ownerId} (now ${ownerTotalSpace} B)`);

        return {
            status: 200,
            body: { publicKeyUnspentSpace: device.unspentSpace, ownerTotalSpace },
        };
    }

    /** A challenge for a session; expired ones are dropped, and at most `MAX_CHALLENGES` kept. */
    private issue(sessionId: string, challenge: string) {
        const now = Date.now();
        for (const [session, issued] of this.challenges) {
            if (now - issued.at > CHALLENGE_TTL_MS) this.challenges.delete(session);
        }
        if (this.challenges.size >= MAX_CHALLENGES) {
            const [oldest] = this.challenges.keys();
            if (oldest !== undefined) this.challenges.delete(oldest);
        }
        this.challenges.set(sessionId, { challenge, at: now });
    }

    /**
     * Serve the HTTP API on `port` (0: any) of 127.0.0.1; resolves with the bound port and a stop.
     *
     * LOCAL PROCESSES ONLY, not web pages: no CORS header, a JSON content type required -- which
     * a page cannot send another origin without a preflight that fails -- and a Host of
     * 127.0.0.1 or localhost, so a page cannot reach it through DNS rebinding either.
     */
    listen(port: number): Promise<{ port: number; close: () => Promise<void> }> {
        const reply = (res: http.ServerResponse, status: number, body: Record<string, unknown>) => {
            res.writeHead(status, { 'content-type': 'application/json' });
            res.end(JSON.stringify(body));
        };
        const server = http.createServer((req, res) => {
            const host = (req.headers.host ?? '').replace(/:\d+$/, '');
            if (host !== '127.0.0.1' && host !== 'localhost') {
                req.resume();

                return reply(res, 403, { error: 'local requests only' });
            }
            if (
                req.method !== 'POST' ||
                !req.headers['content-type']?.startsWith('application/json')
            ) {
                req.resume();

                return reply(res, 415, { error: 'POST a JSON object' });
            }
            const chunks: Buffer[] = [];
            let size = 0;
            req.on('data', (chunk: Buffer) => {
                size += chunk.length;
                if (size > MAX_BODY_BYTES) {
                    reply(res, 413, { error: 'request too large' });
                    req.destroy();
                } else {
                    chunks.push(chunk);
                }
            });
            req.on('end', async () => {
                let parsed: unknown;
                try {
                    parsed = chunks.length
                        ? JSON.parse(Buffer.concat(chunks).toString('utf8'))
                        : {};
                } catch {
                    return reply(res, 400, { error: 'invalid JSON' });
                }
                if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
                    return reply(res, 400, { error: 'POST a JSON object' });
                }
                try {
                    const route = new URL(req.url ?? '/', 'http://x').pathname.replace(/\/$/, '');
                    const { status, body } = await this.handle(
                        route,
                        parsed as Record<string, unknown>,
                    );
                    reply(res, status, body);
                } catch (e) {
                    reply(res, 500, { error: e instanceof Error ? e.message : 'internal error' });
                }
            });
        });

        return new Promise((resolve, reject) => {
            server.once('error', reject);
            server.listen(port, '127.0.0.1', () => {
                const address = server.address();
                resolve({
                    port: typeof address === 'object' && address ? address.port : port,
                    close: () => new Promise(done => server.close(() => done())),
                });
            });
        });
    }
}
