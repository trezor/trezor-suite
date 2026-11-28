import { type PermissionRequest } from '@trezor/connect-common';
import { WardDeleteEntry as WardDeleteEntrySchema } from '@trezor/connect-common/src/types/api/ward/wardDeleteEntry';
import { Assert } from '@trezor/schema-utils';

import type { MethodMessage } from '../../core/AbstractMethod';
import { AbstractMethod } from '../../core/AbstractMethod';
import { SYNC_MESSAGES } from '../../ward/relayAllowlist';
import { stripAbsent } from '../../ward/warddClient';
import { withWarddSession } from '../../ward/warddSession';

/**
 * `WardDeleteEntry`, through wardd when given: sync, the device call with its pulls served, and
 * the leaf handed back to wardd, all on this one session. The device accepts a delete only in a
 * session it synced, and wardd accepts the leaf only under the nonce of that same sync, so the
 * steps cannot be split across calls.
 */
export default class WardDeleteEntry extends AbstractMethod<
    'wardDeleteEntry',
    WardDeleteEntrySchema
> {
    constructor(message: MethodMessage<'wardDeleteEntry'>) {
        const { payload } = message;

        Assert(WardDeleteEntrySchema, payload);

        super(message, {
            app_id: payload.app_id,
            identifier: payload.identifier,
            // This same delete lost a race: the device resolves it (see WardWriteRetry).
            retry: payload.retry,
            wardd: payload.wardd,
        });
    }

    // `management`, as the rest of WARD. Fetching the Evolu node for wardd is what `evoluGetNode`
    // asks `read_xpub` for, so it is asked for here too when it happens.
    get requiredPermissions(): PermissionRequest[] {
        return this.params.wardd?.proof_of_delegated_identity
            ? [{ permission: 'management' }, { permission: 'read_xpub' }]
            : [{ permission: 'management' }];
    }

    get info() {
        return 'Ward delete entry';
    }

    async run() {
        const cmd = this.getDevice().getCommands();
        const { wardd, ...entry } = this.params;

        if (!wardd) {
            return await cmd.typedCall(
                'WardDeleteEntry',
                ['WardLeafAck', 'WardMutationApplied'],
                entry,
            );
        }

        return await withWarddSession(
            cmd,
            { wardd, failOpen: false, syncAllow: SYNC_MESSAGES },
            async ({ call, client, relay }) => {
                const response = await call(
                    'WardDeleteEntry',
                    ['WardLeafAck', 'WardMutationApplied'],
                    entry,
                );
                // A service build has published the change itself.
                if (response.type !== 'WardLeafAck' || !client) return response;

                const applied = await client.call(
                    'applyResult',
                    { ...stripAbsent(response.message), sync: true },
                    relay(SYNC_MESSAGES, 'applyResult'),
                );

                return { ...response, applied };
            },
        );
    }
}
