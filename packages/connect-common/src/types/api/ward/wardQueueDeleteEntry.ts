import type { MessagesSchema as PROTO } from '@trezor/protobuf';
import { type Static, Type } from '@trezor/schema-utils';

import type { Params, Response } from '../../params';

/**
 * Remove what the device holds for an entry. By default ONLY A QUEUED CHANGE: the device discards
 * a change never published, on a screen saying it is lost. `localCopy: true` removes any local
 * record instead -- a pinned copy of a published entry, or a record the device cannot read -- each
 * confirmed on its own screen, saying what is lost.
 *
 * `identifier` is hex-encoded bytes, as every protobuf `bytes` field is here.
 *
 * The WARD entry itself is untouched -- `wardSetEntry` remains the way to write the tree. This is
 * also the only way a record leaves the device: nothing evicts, expires or cleans up.
 *
 * `removed` says what went: `QUEUED_CHANGE` (lost), `LOCAL_COPY` (the published entry is
 * untouched), `UNREADABLE_COPY` or `UNREADABLE_RECORD`. `missing: true` means nothing was removed:
 * the device held nothing there, or -- without `localCopy` -- what it held was not a queued change.
 * That is an answer, not an error, and no screen is shown: a caller reconciling its own view of the
 * queue will ask about changes that have already been published.
 */
export const WardQueueDeleteEntry = Type.Object({
    app_id: Type.Optional(Type.String()),
    identifier: Type.Optional(Type.String()),
    localCopy: Type.Optional(Type.Boolean()),
});
export type WardQueueDeleteEntry = Static<typeof WardQueueDeleteEntry>;

export declare function wardQueueDeleteEntry(
    params: Params<WardQueueDeleteEntry>,
): Response<PROTO.WardQueueDeleteAck>;
