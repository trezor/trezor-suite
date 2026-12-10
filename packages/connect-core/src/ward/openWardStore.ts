import type { WardRelayParams } from '@trezor/connect-common/src/types/api/ward/wardRelay';

import { deriveWardOwnerId, deriveWardOwnerSecret } from './deriveWardOwnerSecret';
import type { DeviceCommands } from '../device/DeviceCommands';

/** One wardd call, with the device lent to it for the messages that call may send. */
export type RelayedCall = (
    method: string,
    params: Record<string, unknown>,
) => Promise<Record<string, unknown>>;

type OpenWardStoreParams = {
    cmd: ReturnType<typeof DeviceCommands>;
    wallet: Pick<WardRelayParams, 'wardId' | 'evoluNode' | 'proof_of_delegated_identity'>;
    relayed: RelayedCall;
    /** Runs this helper's own device call, so a caller with a time budget can account for it. */
    trackDeviceCall?: <T>(deviceCall: () => Promise<T>) => Promise<T>;
};

const runDeviceCall = <T>(deviceCall: () => Promise<T>) => deviceCall();

/**
 * Select the wallet on wardd: by the id given, or the device's own -- which wardd asks the device
 * for, through the relayed call, like every other device message. Owned by its Evolu node's child.
 *
 * Resolves with the Evolu owner id wardd stores the wallet under, derived here from the secret
 * wardd was given (none without one), so a caller funding storage funds this owner and never only
 * the one wardd reports.
 */
export const openWardStore = async ({
    cmd,
    wallet,
    relayed,
    trackDeviceCall = runDeviceCall,
}: OpenWardStoreParams) => {
    const { wardId, proof_of_delegated_identity } = wallet;
    let { evoluNode } = wallet;
    if (!evoluNode && proof_of_delegated_identity) {
        const node = await trackDeviceCall(() =>
            cmd.typedCall('EvoluGetNode', 'EvoluNode', { proof_of_delegated_identity }),
        );
        evoluNode = node.message.data;
    }

    const wardOwnerSecret = evoluNode ? deriveWardOwnerSecret(evoluNode) : undefined;
    await relayed('openStore', {
        ...(wardId ? { wardId } : {}),
        ...(wardOwnerSecret ? { wardOwnerSecret } : {}),
    });

    return wardOwnerSecret ? deriveWardOwnerId(wardOwnerSecret) : undefined;
};
