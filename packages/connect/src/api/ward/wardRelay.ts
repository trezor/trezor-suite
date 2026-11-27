import { type PermissionRequest } from '@trezor/connect-common';
import { ERRORS } from '@trezor/connect-common/src/constants';
import { WardRelay as WardRelaySchema } from '@trezor/connect-common/src/types/api/ward/wardRelay';
import { Assert } from '@trezor/schema-utils';

import type { MethodMessage } from '../../core/AbstractMethod';
import { AbstractMethod } from '../../core/AbstractMethod';
import { openWardStore } from '../../ward/openWardStore';
import { createRelayDevice, getWardRelayAllowlist } from '../../ward/relayAllowlist';
import { type OnDeviceCall, WarddClient, WarddError } from '../../ward/warddClient';

/**
 * `wardRelay`: lend the device to `wardd` for one WARD conversation (sync, flush), or ask it for its
 * status. See the public declaration for the operations; this is the carrier.
 *
 * NO WARD LOGIC HERE, by design. Which message comes next, what a reply means, what to store and
 * when to publish are all wardd's -- the same service every other integration (HWI, BHWI, Lark)
 * talks to. This method's job is the one thing only Connect can do: put a message on THIS device's
 * session and hand back what the device said. `relayCall` is the session's way of doing that
 * without answering the conversation's pulls itself.
 *
 * ONE SESSION FOR THE WHOLE CONVERSATION. A device's WARD sync state belongs to its session, so a
 * sync in one Connect call and a flush in the next would find the second session offline. That is
 * why `flush` is one operation here rather than a loop the caller drives.
 */
export default class WardRelay extends AbstractMethod<'wardRelay', WardRelaySchema> {
    constructor(message: MethodMessage<'wardRelay'>) {
        const { payload } = message;

        Assert(WardRelaySchema, payload);

        super(message, {
            url: payload.url,
            token: payload.token,
            op: payload.op,
            rejoin: payload.rejoin,
            maxBatch: payload.maxBatch,
            wardId: payload.wardId,
            evoluNode: payload.evoluNode,
            proof_of_delegated_identity: payload.proof_of_delegated_identity,
        });
    }

    // `management`, as the rest of WARD -- a flush applies changes to the tree. Fetching the Evolu
    // node is what `evoluGetNode` asks `read_xpub` for, so it is asked for here too when it happens.
    get requiredPermissions(): PermissionRequest[] {
        return this.params.proof_of_delegated_identity
            ? [{ permission: 'management' }, { permission: 'read_xpub' }]
            : [{ permission: 'management' }];
    }

    get info() {
        return 'Ward relay';
    }

    async run() {
        const cmd = this.getDevice().getCommands();
        const { url, token, op } = this.params;

        const device = createRelayDevice({
            cmd,
            allowed: getWardRelayAllowlist(this.params),
            op,
        });

        let client: WarddClient | undefined;
        try {
            client = await WarddClient.connect({ url, token });
            // every op names its wallet -- `status` included, or wardd has no store to report on
            const wardId = await openWardStore({ client, cmd, wallet: this.params });
            const result = await this.callOp(client, device);

            return { ...result, wardId };
        } catch (error) {
            if (error instanceof WarddError)
                throw ERRORS.TypedError('Runtime', `wardd ${error.message}`);
            throw error;
        } finally {
            client?.close();
        }
    }

    private callOp(client: WarddClient, device: OnDeviceCall) {
        const { op } = this.params;
        if (op === 'sync') return client.call('sync', { rejoin: !!this.params.rejoin }, device);
        if (op === 'flush') return client.call('flush', { maxBatch: this.params.maxBatch }, device);
        if (op === 'catchUp') return client.call('catchUp', {}, device);

        return client.call('status');
    }
}
