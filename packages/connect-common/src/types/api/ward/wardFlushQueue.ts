import type { MessagesSchema as PROTO } from '@trezor/protobuf';

import type { Params, Response } from '../../params';

/**
 * Publish ONE change the device has been holding in its own queue.
 *
 * `identifier` is hex-encoded bytes, as every protobuf `bytes` field is here.
 *
 * REQUIRES A SYNCED SESSION. A queued change carries no path, no proof and no root -- it is an
 * intent, and the device re-derives it against current state on the way out, which it cannot do
 * without one.
 *
 * ONE PER CALL: loop while `remaining` is non-zero. There is no transaction to apply a batch under,
 * so one change per round trip is what bounds a partial application to a single retryable step. A
 * caller that ignores `remaining` publishes the first queued change and strands the rest.
 *
 * Pass `app_id` + `identifier` to publish THAT change; pass neither to publish whatever is next. A
 * COMPACT record can only be published by name -- it keeps a hash of its identity, and the device
 * cannot turn a hash back into a keyed path -- and the device says so rather than skipping it.
 *
 * Resolves to `{ type, message }`, as `wardSetEntry`: the same `WardLeafAck`, carrying a leaf the
 * caller must store, because the WARD app owns the replica, and `remaining`. A batch carries its
 * `leaves` and `from_counter` instead of one leaf; an empty queue answers `remaining` alone, with
 * no leaf and no transition.
 */
export declare function wardFlushQueue(
    params: Params<PROTO.WardFlushQueue>,
): Response<
    { type: 'WardLeafAck'; message: PROTO.WardLeafAck }
>;
