import { type PermissionRequest } from '@trezor/connect-common';
import { ERRORS } from '@trezor/connect-common/src/constants';
import { WardRelay as WardRelaySchema } from '@trezor/connect-common/src/types/api/ward/wardRelay';
import { Assert } from '@trezor/schema-utils';

import type { MethodMessage } from '../../core/AbstractMethod';
import { AbstractMethod } from '../../core/AbstractMethod';
import type { DeviceCommands } from '../../device/DeviceCommands';
import type { RelayContext } from '../../device/DeviceCurrentSession';
import { deriveWardOwnerId, deriveWardOwnerSecret } from '../../ward/deriveWardOwnerSecret';
import { WarddClient, WarddError, type WarddMessage, stripAbsent } from '../../ward/warddClient';

/**
 * `wardRelay`: lend the device to `wardd` for one WARD conversation (sync, flush), or ask it for its
 * status. See the public declaration for the operations; this is the carrier.
 *
 * NO WARD LOGIC HERE, by design. Which message comes next, what a reply means, what to store and
 * when to publish are all wardd's -- the same service every other integration (HWI, BHWI)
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
            socket: payload.socket,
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
        const { socket, token, op } = this.params;

        // A device reply in the relay's shape. A device `Failure` throws from the session; it is
        // the conversation's to see, so it goes back to wardd as a Failure rather than ending the
        // call here, and wardd reports it as `device_failure`. So does the session's refusal of a
        // message the wardd call `relay` may not send (`RELAY_DEVICE_CALLS`).
        const device = async (
            relay: RelayContext,
            { name, message }: WarddMessage,
        ): Promise<WarddMessage> => {
            try {
                const res = await cmd.relayCall(name, stripAbsent(message), relay);

                // the relay's form, not the decoder's: see `stripAbsent`
                return { name: res.type, message: stripAbsent(res.message) };
            } catch (error) {
                if (error instanceof ERRORS.TrezorError) {
                    return {
                        name: 'Failure',
                        message: { code: error.code, message: error.message },
                    };
                }
                throw error;
            }
        };

        let client: WarddClient | undefined;
        try {
            const wardd = await WarddClient.connect({ socket, token });
            client = wardd;
            // one wardd call, the device lent to it for the messages that call may send
            const relayed = (method: string, params: Record<string, unknown>) =>
                wardd.call(method, params, message => device({ method, params }, message));
            // every op names its wallet -- `status` included, or wardd has no store to report on
            const wardOwnerId = await this.openStore(cmd, relayed);
            // The WARD owner this call gave wardd the secret of, derived here: a caller funding
            // storage funds this one, never only what wardd reports.
            const withOwner = (result: Record<string, unknown>) =>
                wardOwnerId ? { ...result, wardOwnerId } : result;
            if (op === 'sync') {
                return withOwner(await relayed('sync', { rejoin: !!this.params.rejoin }));
            }
            if (op === 'flush') {
                return withOwner(await relayed('flush', { maxBatch: this.params.maxBatch }));
            }
            if (op === 'catchUp') return withOwner(await relayed('catchUp', {}));

            return withOwner(await wardd.call('status'));
        } catch (error) {
            if (error instanceof WarddError)
                throw ERRORS.TypedError('Runtime', `wardd ${error.message}`);
            throw error;
        } finally {
            client?.close();
        }
    }

    /**
     * Select the wallet: by the id given, or the device's own -- which wardd asks the device for,
     * through the relayed call, like every other device message. Owned by its Evolu node's child.
     */
    private async openStore(
        cmd: ReturnType<typeof DeviceCommands>,
        relayed: (
            method: string,
            params: Record<string, unknown>,
        ) => Promise<Record<string, unknown>>,
    ) {
        const { wardId } = this.params;
        let { evoluNode } = this.params;
        if (!evoluNode && this.params.proof_of_delegated_identity) {
            const node = await cmd.typedCall('EvoluGetNode', 'EvoluNode', {
                proof_of_delegated_identity: this.params.proof_of_delegated_identity,
            });
            evoluNode = node.message.data;
        }
        const wardOwnerSecret = evoluNode ? deriveWardOwnerSecret(evoluNode) : undefined;
        await relayed('openStore', {
            ...(wardId ? { wardId } : {}),
            ...(wardOwnerSecret ? { wardOwnerSecret } : {}),
        });

        return wardOwnerSecret ? deriveWardOwnerId(wardOwnerSecret) : undefined;
    }
}
