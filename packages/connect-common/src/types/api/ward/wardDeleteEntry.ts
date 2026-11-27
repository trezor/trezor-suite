import { MessagesSchema as PROTO } from '@trezor/protobuf';
import { type Static, Type } from '@trezor/schema-utils';

import { WarddSession } from './warddSession';
import type { Params, Response } from '../../params';

/**
 * Remove the WARD entry for (app_id, identifier). The device holds to confirm.
 *
 * ONLINE ONLY: the device needs a synced session and fails without one. An entry already proven
 * absent succeeds with no screen and no change. The device's offline copy of the entry, if it
 * keeps one, is not touched (that is `WardEraseCachedEntry`, a separate consent), and neither is a
 * change still in its queue (`wardQueueDeleteEntry`).
 *
 * WITH `wardd` the whole delete runs in one call: the session is synced through wardd, the
 * device's pulls are answered from it, and the resulting leaf goes back to wardd (`applyResult`
 * with a sync), so the change is published and the device moves to the new head. `applied` is
 * wardd's answer. A wardd that is unreachable, refuses or is late fails the call; nothing was
 * changed then.
 *
 * WITHOUT `wardd` the call is the plain device call, its pulls answered by the registered
 * `wardProvider`, and the ack comes back as `wardSetEntry`'s does: a `WardLeafAck` the caller must
 * publish, or a `WardMutationApplied` the device has published itself. Branch on `type`.
 */
export const WardDeleteEntry = Type.Composite([
    PROTO.WardDeleteEntry,
    Type.Object({
        wardd: Type.Optional(WarddSession),
    }),
]);
export type WardDeleteEntry = Static<typeof WardDeleteEntry>;

export type WardDeleteEntryResult =
    | { type: 'WardLeafAck'; message: PROTO.WardLeafAck; applied?: Record<string, unknown> }
    | { type: 'WardMutationApplied'; message: PROTO.WardMutationApplied };

export declare function wardDeleteEntry(
    params: Params<WardDeleteEntry>,
): Response<WardDeleteEntryResult>;
