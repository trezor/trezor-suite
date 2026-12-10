import type { MessagesSchema as PROTO } from '@trezor/protobuf';

import type { Params, Response } from '../../params';

/**
 * Remove what the device holds for an entry: a queued change, a pinned copy, or a record the
 * device cannot read -- each confirmed on its own screen, saying what is lost.
 *
 * `identifier` is hex-encoded bytes, as every protobuf `bytes` field is here.
 *
 * The WARD entry itself is untouched -- `wardSetEntry` remains the way to write the tree. This is
 * also the only way a record leaves the device: nothing evicts, expires or cleans up.
 *
 * `missing: true` means the device held nothing there. That is an answer, not an error: a caller
 * reconciling its own view of the queue will ask about changes that have already been published.
 */
export declare function wardQueueDeleteEntry(
    params: Params<PROTO.WardQueueDeleteEntry>,
): Response<PROTO.WardQueueDeleteAck>;
