import type { WardRelay } from '@trezor/connect-common/src/types/api/ward/wardRelay';

import { deriveWardOwnerSecret } from './deriveWardOwnerSecret';
import type { DeviceCommands } from '../device/DeviceCommands';

/** One wardd call, with the device lent to it for the messages that call may send. */
export type RelayedCall = (
    method: string,
    params: Record<string, unknown>,
) => Promise<Record<string, unknown>>;

type OpenWardStoreParams = {
    cmd: ReturnType<typeof DeviceCommands>;
    wallet: Pick<WardRelay, 'wardId' | 'evoluNode' | 'proof_of_delegated_identity'>;
    relayed: RelayedCall;
    /** Runs this helper's own device call, so a caller with a time budget can account for it. */
    trackDeviceCall?: <T>(deviceCall: () => Promise<T>) => Promise<T>;
};

const runDeviceCall = <T>(deviceCall: () => Promise<T>) => deviceCall();

/**
 * Select the wallet on wardd: by the id given, or the device's own -- which wardd asks the device
 * for, through the relayed call, like every other device message. Owned by its Evolu node's child.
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

    return relayed('openStore', {
        ...(wardId ? { wardId } : {}),
        ...(evoluNode ? { wardOwnerSecret: deriveWardOwnerSecret(evoluNode) } : {}),
    });
};
