/**
 * How a WARD command actually runs — the counterpart to `wardCommands.ts`, which declares the
 * commands but is deliberately kept free of any device or @trezor/connect dependency.
 *
 * OWNS: mapping the command's inputs onto the wire message, the rules about what cannot run yet,
 * and the backup blob's encoding.
 *
 * `--queue` IS A MODE, AND IT PICKS THE MESSAGE. The queue has its own requests, so `--queue`
 * sends `WardQueueSetEntry` and gets back a path and nothing else, while without it
 * `WardSetEntry` goes out and the device requires a synced session. Neither call can answer the
 * other's shape, so there is nothing to assert after the fact -- which is the point of the wire
 * having two requests rather than one with a hidden mode.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';

import TrezorConnect, { type Device } from '@trezor/connect';
// eslint-disable-next-line @typescript-eslint/no-restricted-imports -- the wardd binding is not public API yet: the barrel takes no code exports (#27376)
import { defaultWarddSocket } from '@trezor/connect-core/src/ward/warddClient';
import { protobufManager } from '@trezor/protobuf';
import {
    QuotaManagerError,
    SUITE_SYNC_ENDPOINTS,
    type SuiteSyncEnvironment,
    ensureOwnerStorage,
    proofOfDelegatedIdentity,
} from '@trezor/ward-core';

import { args } from './args';
import { type WardCommandContext, type WardCommandName, wardCommands } from './wardCommands';

/** Protobuf `bytes` cross the connect boundary as hex. */
const toHex = (value: string) => Buffer.from(value, 'utf8').toString('hex');
const fromHex = (value: string) => Buffer.from(value, 'hex').toString('utf8');

const DEFAULT_APP_ID = 'connect-cli';

/**
 * Where wardd is and how to prove we may use it: `--wardd[=socket]` and its token, taken from
 * `--wardd-token`, `--wardd-token-file`, or the file wardd itself writes on first start.
 */
export const warddOptions = () => {
    const socket = typeof args.wardd === 'string' ? args.wardd : defaultWarddSocket();
    if (typeof args['wardd-token'] === 'string') return { socket, token: args['wardd-token'] };
    const file =
        typeof args['wardd-token-file'] === 'string'
            ? args['wardd-token-file']
            : path.join(os.homedir(), '.trezor-ward', 'token');
    try {
        return { socket, token: fs.readFileSync(file, 'utf8').trim() };
    } catch {
        throw new Error(
            `no wardd token: pass --wardd-token, or --wardd-token-file (${file} not readable)`,
        );
    }
};

/**
 * `--suite-sync=local|dev|prod` or `--quota-manager=URL`: the Quota Manager that funds the WARD
 * owner on the relay wardd replicates through. Pass the same Suite Sync as wardd was started with.
 */
export const quotaManagerUrl = (): string | undefined => {
    const suiteSync = args['suite-sync'];
    if (typeof suiteSync === 'string') {
        if (!Object.hasOwn(SUITE_SYNC_ENDPOINTS, suiteSync)) {
            throw new Error(`--suite-sync takes ${Object.keys(SUITE_SYNC_ENDPOINTS).join(', ')}`);
        }

        return SUITE_SYNC_ENDPOINTS[suiteSync as SuiteSyncEnvironment].quotaManagerUrl;
    }

    return typeof args['quota-manager'] === 'string' ? args['quota-manager'] : undefined;
};

/**
 * The device's delegated Suite Sync key, and with it the proof the device wants before it hands out
 * the Evolu node that wardd derives the WARD owner from. Both stay on this host: wardd receives only
 * the owner secret (Connect derives it), the Quota Manager only signatures.
 */
const delegatedIdentity = async (device: Device) => {
    const result = await TrezorConnect.evoluGetDelegatedIdentityKey({ device });
    if (!result.success) {
        throw new Error(`evoluGetDelegatedIdentityKey: ${result.error.message}`);
    }
    const delegatedKey = result.payload.private_key;

    return { delegatedKey, proof: proofOfDelegatedIdentity(delegatedKey, 'EvoluGetNode') };
};

/**
 * Give the WARD owner the storage wardd says it needs, from the device's Suite Sync quota, and
 * report what wardd says afterwards. wardd sees the larger limit and resynchronizes by itself, so
 * the records that waited go out.
 *
 * ONLY THE OWNER CONNECT DERIVED: Connect handed wardd this wallet's WARD owner secret and reports
 * the owner id it derives from it (`wardOwnerId`). A wardd naming another owner -- not the wardd
 * this was meant for, or a bug -- is not funded. `ensureOwnerStorage` also caps each call.
 */
const fundWardOwner = async (
    status: () => Promise<Record<string, any>>,
    first: Record<string, any>,
    delegatedKey: string,
    quotaManager: string,
) => {
    const before = first.replication as Record<string, any> | undefined;
    if (!before) return { note: 'wardd keeps this wallet in memory; nothing to fund' };
    if (!(before.needBytes > 0)) return { replication: before };
    try {
        const funded = await ensureOwnerStorage({
            quotaManagerUrl: quotaManager,
            delegatedKey,
            ownerId: String(first.wardOwnerId),
            reportedOwnerId: before.ownerId,
            needBytes: before.needBytes,
            ownerLimitSeen: typeof before.limitBytes === 'number' ? before.limitBytes : undefined,
        });

        return { funded, replication: (await status()).replication };
    } catch (error) {
        if (!(error instanceof QuotaManagerError)) throw error;

        return { fundingFailed: error.kind, message: error.message, replication: before };
    }
};

/**
 * `ward_sync`, `ward_status`, `ward_flush --wardd`: one `wardRelay` call each, so the whole
 * conversation runs on ONE device session -- the device's WARD sync state is session state, and
 * connect opens a new session per method call.
 *
 * WITH A QUOTA MANAGER, wardd stores the wallet in Evolu under its WARD owner and replicates it
 * through Suite Sync. The call then also funds that owner when wardd reports it short of storage,
 * and the result says whether the records reach other hosts (`storage`).
 */
const wardRelay = async (
    device: Device,
    params: Record<string, any>,
    op: 'sync' | 'flush' | 'status',
    extra: { rejoin?: boolean; maxBatch?: number } = {},
) => {
    const identity = params.quotaManager ? await delegatedIdentity(device) : undefined;
    const call = async (o: typeof op, more: typeof extra = {}): Promise<Record<string, any>> => {
        const result = await TrezorConnect.wardRelay({
            device,
            ...params.wardd,
            op: o,
            ...(identity ? { proof_of_delegated_identity: identity.proof } : {}),
            ...more,
        });
        if (!result.success) {
            throw new Error(`${result.error.code}: ${result.error.message}`);
        }

        return result.payload as Record<string, any>;
    };
    const payload = await call(op, extra);
    if (!identity) return payload;
    const status = () => call('status');

    return {
        ...payload,
        storage: await fundWardOwner(
            status,
            op === 'status' ? payload : await status(),
            identity.delegatedKey,
            params.quotaManager,
        ),
    };
};

const wardSync = ({ params }: WardCommandContext, device: Device) =>
    wardRelay(device, params, 'sync', { rejoin: params.rejoin || undefined });

const wardStatus = ({ params }: WardCommandContext, device: Device) =>
    wardRelay(device, params, 'status');

/**
 * The backup blob: `0x` + the protobuf-encoded `WardQueueGetAck`.
 *
 * NOT A FORMAT OF OUR OWN. The ack IS the backup, protobuf already frames it, and the same encoder
 * the transport uses converts its `bytes` fields to and from hex. A hand-rolled concatenation would
 * be a second framing to keep in step with a message that has already changed twice.
 *
 * The blob is opaque on purpose: a user copies it between two commands and never reads it, so
 * nothing here needs to be legible -- and nothing outside the device can make one, since it carries
 * a MAC only the wallet's own key produces.
 */
const encodeBackup = (ack: Record<string, unknown>) => {
    // Drop absent fields: `decode` reports them as `null`, and `encode` passes null straight into
    // fromJson, which rejects it for a scalar. This is the whole reason the helper exists rather
    // than a one-line call at each site.
    const present = Object.fromEntries(
        Object.entries(ack).filter(([, value]) => value !== null && value !== undefined),
    );

    return `0x${protobufManager.encode('WardQueueGetAck', present).message.toString('hex')}`;
};

const decodeBackup = (blob: string) => {
    const hex = blob.startsWith('0x') || blob.startsWith('0X') ? blob.slice(2) : blob;
    if (!/^[0-9a-fA-F]*$/.test(hex) || hex.length % 2 !== 0) {
        throw new Error('--entry must be hex, as printed by ward_backup');
    }

    try {
        return protobufManager.decode('WardQueueGetAck', Buffer.from(hex, 'hex')).message as Record<
            string,
            any
        >;
    } catch {
        // The decoder's own complaint is about protobuf framing ("premature EOF"), which tells a
        // user nothing about what they typed. What they need to know is that this is not a blob
        // ward_backup produced.
        throw new Error('--entry is not a ward_backup blob: it does not decode');
    }
};

const wardAdd = async (context: WardCommandContext, device: Device) => {
    const { queue, params } = context;

    if (!queue) {
        // Refused plainly rather than by letting the stub provider's "serveEntry is not implemented"
        // be what the user sees: an applying write needs a host store to pull from and prove
        // against, and no provider is wired yet.
        throw new Error(
            'an applying WARD write needs a registered wardProvider (host store) and a synced session; not wired yet — pass --queue to hold the change on the device',
        );
    }

    const result = await TrezorConnect.wardQueueSetEntry({
        device,
        app_id: params.appid ?? DEFAULT_APP_ID,
        identifier: toHex(params.ident),
        value: toHex(params.value),
        compact: params.compact ? true : undefined,
    });

    if (!result.success) {
        throw new Error(`${result.error.code}: ${result.error.message}`);
    }

    // `Success` already means "held, not applied", so there is nothing to check and nothing to
    // report from it: a queued change has no path worth naming until it reaches the tree.
    return { queued: true };
};

/**
 * `--target=VAR` prints `VAR=0x…` on STDOUT, so a caller can capture the blob and hand it straight to
 * ward_restore:
 *
 *   eval "$(… ward_backup --target=BLOB | grep -E '^BLOB=0x')"
 *   … ward_restore --entry="$BLOB"
 *
 * An assignment rather than the bare blob because a child process cannot set its parent's variable.
 * The grep is not optional: this CLI logs its progress to stdout as well, so eval'ing everything it
 * printed would fail on the first log line -- see `e2e/ward-queue.sh`.
 */
const captureTarget = (target: string, blob: string) => {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(target)) {
        throw new Error(`--target must be a shell variable name, got "${target}"`);
    }

    // fs.writeSync, not console.log: stdout is a PIPE when a caller captures it, and writes to a
    // pipe are asynchronous -- the `process.exit` that ends every CLI run discards whatever is still
    // buffered, so the assignment silently never arrives. Found by the e2e script, which captured an
    // empty variable.
    fs.writeSync(1, `${target}=${blob}\n`);
};

const wardBackup = async (context: WardCommandContext, device: Device) => {
    const { queue, params } = context;

    if (!queue) {
        throw new Error(
            "ward_backup reads the device's own queue; pass --queue (there is no online export)",
        );
    }

    const result = await TrezorConnect.wardQueueGetEntry({
        device,
        app_id: params.appid,
        identifier: toHex(params.ident),
    });

    if (!result.success) {
        throw new Error(`${result.error.code}: ${result.error.message}`);
    }

    const ack = result.payload as Record<string, any>;

    if (ack.missing) {
        return { missing: true, note: 'nothing queued or kept on the device for this key' };
    }

    if (!ack.mac) {
        // A pinned copy: WARD already holds that value, so there is no intent to re-queue and the
        // device issues no MAC. Printing a blob anyway would hand back something ward_restore is
        // guaranteed to be refused for, which is worse than saying so here.
        return {
            restorable: false,
            note: 'an offline copy, not a queued change -- there is nothing to restore',
            value: ack.value ? fromHex(ack.value) : undefined,
        };
    }

    const entry = encodeBackup(ack);

    if (params.target !== undefined) {
        captureTarget(params.target, entry);

        return { captured: params.target };
    }

    return { entry };
};

/**
 * `ward_display`: show the user what the DEVICE holds for (app_id, identifier).
 *
 * OFFLINE ONLY TODAY, and the flag says so rather than the mode being inferred. `WardGetEntry` --
 * the online read -- pulls the entry from the host and refuses without a synced session, and this
 * CLI has neither a host store to serve it from nor the sync round that would make the session
 * count as synced. So the offline read is asked for by name, exactly as the device asks for it:
 * `WardQueueGetEntry`, which reads the device's own store and emits no pull at all.
 *
 * THE SAME REQUEST AS ward_backup, A DIFFERENT ANSWER. Both read the device's store, because there
 * is one message for that; what separates them is what they hand back. A backup returns the opaque
 * blob and never the value; a display returns the VALUE and never the MAC. Printing the MAC here
 * would turn every look at an entry into an export of a restorable intent, which is a different act
 * and one the screen the device shows does not describe.
 *
 * WHAT THE SCREEN SAYS IS THE POINT. The device distinguishes a change the user queued that no host
 * has taken yet from a copy it merely keeps, and warns that neither has been checked against a
 * host. That distinction is reported here as `pending`, so a caller never has to guess which of the
 * two it just showed the user.
 */
const wardDisplay = async (context: WardCommandContext, device: Device) => {
    const { queue, params } = context;

    if (!queue) {
        throw new Error(
            'an online WARD read pulls the entry from the host and needs a registered wardProvider and a synced session; not wired yet — pass --queue to show what the DEVICE holds',
        );
    }

    const result = await TrezorConnect.wardQueueGetEntry({
        device,
        app_id: params.appid,
        identifier: toHex(params.ident),
    });

    if (!result.success) {
        throw new Error(`${result.error.code}: ${result.error.message}`);
    }

    const ack = result.payload as Record<string, any>;

    if (ack.missing) {
        return { missing: true, note: 'nothing queued or kept on the device for this key' };
    }

    // `pending` is reported rather than folded into a single "found": a queued change is what THIS
    // device believes and no host has taken, while a pinned copy is a value WARD already holds. The
    // device shows those as two different screens, and a caller that collapsed them would describe
    // the user's own unpublished change as an established fact.
    return {
        displayed: true,
        pending: !!ack.pending,
        value: ack.value !== undefined && ack.value !== null ? fromHex(ack.value) : undefined,
    };
};

const wardDelete = async (context: WardCommandContext, device: Device) => {
    const { queue, params } = context;

    if (!queue) {
        // The tree delete needs a synced session and a provider to prove the entry's current value
        // with; neither is wired. Removing what the DEVICE holds needs neither, which is why only
        // that half runs today.
        throw new Error(
            'a WARD delete against the tree needs a registered wardProvider and a synced session; not wired yet — pass --queue to remove what the DEVICE holds instead',
        );
    }

    // `--local-copy`: any local record -- a pinned copy, an unreadable record -- not only a queued
    // change. Without it the device leaves a pinned copy alone and answers `missing`.
    const result = await TrezorConnect.wardQueueDeleteEntry({
        device,
        app_id: params.appid ?? DEFAULT_APP_ID,
        identifier: toHex(params.ident),
        localCopy: params.localCopy ? true : undefined,
    });

    if (!result.success) {
        throw new Error(`${result.error.code}: ${result.error.message}`);
    }

    // `missing` is reported, not thrown: asking about a change that has already been published is an
    // ordinary thing for a caller reconciling its own view of the queue to do.
    if (result.payload.missing) {
        return params.localCopy
            ? { missing: true, note: 'the device held nothing for this key' }
            : {
                  missing: true,
                  note: 'nothing was queued for this key; a copy the device keeps goes only with --local-copy',
              };
    }

    // a discarded change is lost; a removed copy leaves the published entry untouched
    return result.payload.removed === 'QUEUED_CHANGE' || !result.payload.removed
        ? { discarded: true }
        : { removed: result.payload.removed };
};

const wardRestore = async (context: WardCommandContext, device: Device) => {
    const { queue, params } = context;

    if (!queue) {
        throw new Error("ward_restore puts a change back into the device's queue; pass --queue");
    }

    const backup = decodeBackup(params.entry);
    if (!backup.mac) {
        throw new Error(
            'this backup carries no MAC, so it is not a queued change; only ward_backup output with an `entry` can be restored',
        );
    }

    // Exactly the four fields the restore takes. The device derives the path and the key space
    // itself and MACs what it derived, so there is nothing else to send and nothing to get wrong.
    const result = await TrezorConnect.wardQueueSetEntry({
        device,
        app_id: backup.app_id,
        identifier: backup.identifier,
        value: backup.value,
        mac: backup.mac,
        compact: params.compact ? true : undefined,
    });

    if (!result.success) {
        throw new Error(`${result.error.code}: ${result.error.message}`);
    }

    return { queued: true, restored: true };
};

/**
 * `ward_flush`: publish ONE change the device has been holding, and say how many are left.
 *
 * THE OTHER END OF THE QUEUE, and the only command here that both reads the device's store and
 * leaves it. Everything else in this file either puts a change into that store or takes one out of
 * it; this one applies a change to the TREE, which is why it needs a backend and why `--queue` is
 * refused rather than ignored.
 *
 * NOT A REPLAY OF THE QUEUED REQUEST. A change made offline has no path, no proof material and no
 * root -- it is an intent, and an intent formed while the tree was at one state is not applicable at
 * another. The device re-derives it against current state on the way out, which is the whole reason
 * this is a request of its own rather than the host re-sending what it queued.
 *
 * ONE PER CALL, AND THE CALLER LOOPS ON `remaining`. There is no transaction to apply a batch under,
 * so one change per round trip is what bounds a partial application to a single retryable step. A
 * caller that ignores `remaining` publishes the first queued change and strands the rest -- which is
 * exactly why it is reported here rather than folded into a boolean.
 */
const wardFlush = async (context: WardCommandContext, device: Device) => {
    const { queue, params } = context;

    if (queue) {
        throw new Error(
            "ward_flush publishes a queued change to the tree, which is the opposite of --queue (the device's own store); drop the flag",
        );
    }

    // THROUGH wardd, the queue is drained whole: wardd syncs, flushes, stores, publishes and syncs
    // again, round after round, on one session. Naming an entry is a single-change publish, which
    // this path does not do -- refused rather than silently draining everything instead.
    if (params.wardd) {
        if (params.appid !== undefined || params.ident !== undefined) {
            throw new Error(
                'ward_flush --wardd drains the whole queue; it does not publish one named change',
            );
        }

        const drained = await wardRelay(device, params, 'flush', { maxBatch: params.batch });

        return drained;
    }

    throw new Error(
        "publishing a queued change pulls the entry's current leaf and proves it against a synced session, which needs a host store — pass --wardd to use the local WARD service",
    );
};

/**
 * `ward_reset_app`: retire the pinned WARD app.
 *
 * THE DEVICE PINS ONE APP. The first host to send a user-facing WARD message is recorded in flash by
 * its static key, on a held confirmation, and every other host is refused from then on -- so a device
 * has one party operating WARD, chosen by the user, rather than every host that ever paired. This is
 * how that choice is undone.
 *
 * THE ONLY WARD COMMAND HERE THAT NEEDS NO --queue AND NO --wardd, and the only one that works
 * when nothing else does: the reason to run it is that the pinned app cannot ask any more. It does
 * not read the tree, so it needs no backend; it does not touch the queue, so --queue means nothing.
 *
 * NOTHING IS DISCARDED -- every entry, queued change and root survives -- and the device's `Success`
 * message says whether a pin was actually retired, which the absence of an error does not.
 */
const wardResetApp = async (context: WardCommandContext, device: Device) => {
    const { queue } = context;

    if (queue) {
        throw new Error(
            "ward_reset_app is about which app may operate WARD, not about the device's queue; drop --queue",
        );
    }

    const result = await TrezorConnect.wardResetApp({ device });

    if (!result.success) {
        throw new Error(`${result.error.code}: ${result.error.message}`);
    }

    // Reported rather than flattened into "reset: true": a device nobody had claimed answers just as
    // happily, and a caller that could not tell the two apart would report having taken the role away
    // from an app that was never there.
    if (result.payload.message !== 'WARD app forgotten') {
        return { reset: true, wasBound: false, note: 'no app held the WARD role' };
    }

    return { reset: true, wasBound: true, note: 'the next app to make a WARD request claims it' };
};

export const runWardCommand = (
    name: WardCommandName,
    context: WardCommandContext,
    device: Device,
): Promise<unknown> => {
    if (name === 'ward_add') {
        return wardAdd(context, device);
    }

    if (name === 'ward_backup') {
        return wardBackup(context, device);
    }

    if (name === 'ward_restore') {
        return wardRestore(context, device);
    }

    if (name === 'ward_display') {
        return wardDisplay(context, device);
    }

    if (name === 'ward_flush') {
        return wardFlush(context, device);
    }

    if (name === 'ward_reset_app') {
        return wardResetApp(context, device);
    }

    if (name === 'ward_sync') {
        return wardSync(context, device);
    }

    if (name === 'ward_status') {
        return wardStatus(context, device);
    }

    if (name === 'ward_delete') {
        // `--queue` removes what the DEVICE holds rather than deleting a WARD entry -- there is no such
        // thing as a queued deletion, because EMPTY_PART is plaintext and a host able to hand over
        // delete leaves could delete anything.
        return wardDelete(context, device);
    }

    return wardCommands[name].run(context);
};
