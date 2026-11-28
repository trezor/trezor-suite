import { ERRORS } from '@trezor/connect-common/src/constants';
import type { WardRelay } from '@trezor/connect-common/src/types/api/ward/wardRelay';

import { deriveWardOwnerSecret } from './deriveWardOwnerSecret';
import type { WarddClient } from './warddClient';
import type { DeviceCommands } from '../device/DeviceCommands';

type OpenWardStoreParams = {
    client: WarddClient;
    cmd: ReturnType<typeof DeviceCommands>;
    wallet: Pick<WardRelay, 'wardId' | 'evoluNode' | 'proof_of_delegated_identity'>;
    /** Runs each device call, so a caller with a time budget can account for them. */
    trackDeviceCall?: <T>(deviceCall: () => Promise<T>) => Promise<T>;
};

const runDeviceCall = <T>(deviceCall: () => Promise<T>) => deviceCall();

/**
 * Select the wallet on wardd: by the id given, or the device's own; owned by its Evolu node's child.
 * Resolves with the wallet's id, so a caller can name it next time and skip the `WardSync`.
 */
export const openWardStore = async ({
    client,
    cmd,
    wallet,
    trackDeviceCall = runDeviceCall,
}: OpenWardStoreParams) => {
    let { wardId, evoluNode } = wallet;
    if (!wardId) {
        const ack = await trackDeviceCall(() => cmd.relayCall('WardSync', {}));
        wardId = (ack.message as { ward_id?: string }).ward_id;
        if (!wardId) throw ERRORS.TypedError('Runtime', 'the device reported no ward_id');
    }
    const { proof_of_delegated_identity } = wallet;
    if (!evoluNode && proof_of_delegated_identity) {
        const node = await trackDeviceCall(() =>
            cmd.typedCall('EvoluGetNode', 'EvoluNode', { proof_of_delegated_identity }),
        );
        evoluNode = node.message.data;
    }
    await client.call('openStore', {
        wardId,
        ...(evoluNode ? { wardOwnerSecret: deriveWardOwnerSecret(evoluNode) } : {}),
    });

    return wardId;
};
