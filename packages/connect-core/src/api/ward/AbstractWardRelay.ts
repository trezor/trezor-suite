import { type PermissionRequest } from '@trezor/connect-common';
import { ERRORS } from '@trezor/connect-common/src/constants';
import type { WardRelayParams } from '@trezor/connect-common/src/types/api/ward/wardRelay';

import type { MethodMessage, MethodReturnType } from '../../core/AbstractMethod';
import { AbstractMethod } from '../../core/AbstractMethod';
import type { DeviceCommands } from '../../device/DeviceCommands';
import type { RelayContext } from '../../device/DeviceCurrentSession';
import { deriveWardOwnerId, deriveWardOwnerSecret } from '../../ward/deriveWardOwnerSecret';
import { WarddClient, WarddError, type WarddMessage, stripAbsent } from '../../ward/warddClient';

export type WardRelayMethodName =
    'wardRelaySync' | 'wardRelayFlush' | 'wardRelayCatchUp' | 'wardRelayStatus';

type WardRelayCall = WardRelayParams & {
    /** The wardd call this method makes. */
    op: 'sync' | 'flush' | 'catchUp' | 'status';
    rejoin?: boolean;
    maxBatch?: number;
};

// Only carries messages between wardd and the device; all WARD logic lives in wardd, shared with
// the other integrations. A whole conversation runs in one call because the device's WARD sync
// state belongs to its session.
export abstract class AbstractWardRelay<Name extends WardRelayMethodName> extends AbstractMethod<
    Name,
    WardRelayCall
> {
    constructor(
        message: MethodMessage<Name>,
        payload: WardRelayParams,
        op: WardRelayCall['op'],
        extra: Pick<WardRelayCall, 'rejoin' | 'maxBatch'> = {},
    ) {
        super(message, {
            socket: payload.socket,
            token: payload.token,
            op,
            ...extra,
            wardId: payload.wardId,
            evoluNode: payload.evoluNode,
            proof_of_delegated_identity: payload.proof_of_delegated_identity,
        });
    }

    // Fetching the Evolu node needs `read_xpub`, as in `evoluGetNode`.
    get requiredPermissions(): PermissionRequest[] {
        return this.params.proof_of_delegated_identity
            ? [{ permission: 'management' }, { permission: 'read_xpub' }]
            : [{ permission: 'management' }];
    }

    get info() {
        return 'Ward relay';
    }

    run(): Promise<MethodReturnType<Name>> {
        return this.relay() as Promise<MethodReturnType<Name>>;
    }

    private async relay() {
        const cmd = this.getDevice().getCommands();
        const { socket, token, op } = this.params;

        // A device `Failure`, or the session's refusal of a message this wardd call may not send
        // (`RELAY_DEVICE_CALLS`), goes back to wardd, which reports it as `device_failure`, rather
        // than ending the call here.
        const device = async (
            relay: RelayContext,
            { name, message }: WarddMessage,
        ): Promise<WarddMessage> => {
            try {
                const res = await cmd.relayCall(name, stripAbsent(message), relay);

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
            // Every op needs the wallet's store, `status` included.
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

    // Without `wardId`, wardd asks the device for its wallet through the relayed call.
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
