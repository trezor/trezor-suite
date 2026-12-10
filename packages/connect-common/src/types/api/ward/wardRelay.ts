import { type Static, Type } from '@trezor/schema-utils';

import type { Params, Response } from '../../params';

/**
 * Lends the device to `wardd`, the local WARD service, for one conversation. Pulls go to wardd, not
 * to the registered `wardProvider`; button requests, PIN and passphrase are handled as for any
 * other call.
 *
 * - `sync`: bring the device to the WM's head. A device off the WM's history needs `rejoin: true`,
 *   confirmed on the device, which discards its changes above the fork.
 * - `flush`: publish the device's queue, one change per transition or up to `maxBatch` folded into
 *   one, syncing after each.
 * - `catchUp`: with no WM, walk the device to the replica's head, for this session only unless the
 *   user allowed persisting it or the firmware is built without a WM.
 * - `status`: the replica's head and the WM's, without the device.
 *
 * `wardId` selects the wallet; when omitted the device is asked. The replica is owned by a child of
 * the wallet's Evolu node: pass `evoluNode`, or `proof_of_delegated_identity` to fetch it from the
 * device. `token` is wardd's pairing token; `socket` defaults to `~/.trezor-ward/wardd.sock` (a
 * named pipe on Windows) and is reachable only from a native app. wardd's error code is kept in the
 * message (`wardd needs_rejoin: ...`).
 */
export const WardRelay = Type.Object({
    socket: Type.Optional(Type.String()),
    token: Type.String(),
    op: Type.Union([
        Type.Literal('sync'),
        Type.Literal('flush'),
        Type.Literal('catchUp'),
        Type.Literal('status'),
    ]),
    rejoin: Type.Optional(Type.Boolean()),
    maxBatch: Type.Optional(Type.Number()),
    wardId: Type.Optional(Type.String()),
    evoluNode: Type.Optional(Type.String()),
    proof_of_delegated_identity: Type.Optional(Type.String()),
});
export type WardRelay = Static<typeof WardRelay>;

export declare function wardRelay(params: Params<WardRelay>): Response<Record<string, unknown>>;
