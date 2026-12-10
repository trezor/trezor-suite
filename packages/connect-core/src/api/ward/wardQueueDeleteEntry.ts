import { type PermissionRequest } from '@trezor/connect-common';
import { WardQueueDeleteEntry as WardQueueDeleteEntrySchema } from '@trezor/connect-common/src/types/api/ward/wardQueueDeleteEntry';
import type { MessagesSchema as PROTO } from '@trezor/protobuf';
import { Assert } from '@trezor/schema-utils';

import type { MethodMessage } from '../../core/AbstractMethod';
import { AbstractMethod } from '../../core/AbstractMethod';

/**
 * `WardQueueDeleteEntry`: remove what the DEVICE holds for an entry -- a queued change, or with
 * `localCopy` (`local_copy` on the wire) any local record: a pinned copy, or a record this
 * firmware cannot read.
 *
 * NOT A WARD DELETION. Nothing here touches the trie: what is removed lives only in the device's
 * own store, so no leaf, root or counter is involved. `wardSetEntry` with an empty value is not the
 * same thing either -- removing an entry from the tree is `WardDeleteEntry`, which requires a synced
 * session.
 *
 * ONE MESSAGE, A SCREEN PER QUESTION. "Do not publish this change" and "stop keeping this value
 * here" are different questions, so the device asks each on its own screen -- and the caller says
 * which it means: without `local_copy` only a queued change goes, so a host draining its queue
 * never removes a copy the user pinned. The ack's `removed` says what went. This is also the only
 * way a record leaves the device: nothing evicts, expires or cleans up.
 *
 * `missing` IS AN ANSWER, NOT A FAILURE, and the ack carries it rather than the call throwing: a
 * host reconciling its own view of the queue will legitimately ask about a change that has already
 * been published, and a Failure would make that ordinary case look like a fault.
 */
export default class WardQueueDeleteEntry extends AbstractMethod<
    'wardQueueDeleteEntry',
    PROTO.WardQueueDeleteEntry
> {
    constructor(message: MethodMessage<'wardQueueDeleteEntry'>) {
        const { payload } = message;

        Assert(WardQueueDeleteEntrySchema, payload);

        const params = {
            app_id: payload.app_id,
            identifier: payload.identifier,
            // any local record, not only a queued change; without it the device answers `missing`
            // for a pinned copy, with no screen
            local_copy: payload.localCopy,
        };

        super(message, params);
    }

    // As the rest of the WARD queue: this changes device state, and `GRANTABLE_PERMISSIONS` is the
    // set a 3rd-party app can be given -- removing another application's records does not belong in
    // it.
    get requiredPermissions(): PermissionRequest[] {
        return [{ permission: 'management' }];
    }

    get info() {
        return 'Ward queue delete entry';
    }

    async run() {
        const cmd = this.getDevice().getCommands();
        const response = await cmd.typedCall(
            'WardQueueDeleteEntry',
            'WardQueueDeleteAck',
            this.params,
        );

        return response.message;
    }
}
