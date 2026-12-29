import { base58 } from '@scure/base';

import { Bundle, GetPublicKey as GetPublicKeySchema } from '@trezor/connect-common';
import type { PROTO } from '@trezor/connect-common';
import { Assert } from '@trezor/schema-utils';

import type { MethodContext, MethodMessage } from '../../../core/AbstractMethod';
import { AbstractMethod } from '../../../core/AbstractMethod';
import { getMiscNetwork } from '../../../data/coinInfo';
import { getSerializedPath, validatePath } from '../../../utils/pathUtils';
import { bundlify } from '../../common/paramsValidator';
import { runBundle } from '../../common/runBundle';

export default class SolanaGetPublicKey extends AbstractMethod<
    'solanaGetPublicKey',
    PROTO.SolanaGetPublicKey[]
> {
    hasBundle?: boolean;

    constructor(message: MethodMessage<'solanaGetPublicKey'>) {
        const { hasBundle, payload } = bundlify(message.payload);

        // validate bundle type
        Assert(Bundle(GetPublicKeySchema), payload);

        const params = payload.bundle.map(batch => {
            const path = validatePath(batch.path, 2);

            return {
                address_n: path,
                show_display: typeof batch.showOnTrezor === 'boolean' ? batch.showOnTrezor : false,
            };
        });

        super(message, params);

        this.hasBundle = hasBundle;
        this.confirmMissingBackup = true;
        this.requiredDeviceCapabilities = ['Capability_Solana'];
        this.requiredFirmwareCoins = [getMiscNetwork('sol')];
    }

    run({ sendCoreMessage }: MethodContext) {
        const cmd = this.getDevice().getCommands();

        return runBundle({
            items: this.params,
            hasBundle: this.hasBundle,
            sendCoreMessage,
            call: async batch =>
                (await cmd.typedCall('SolanaGetPublicKey', 'SolanaPublicKey', batch)).message,
            toResult: ({ public_key }, { address_n }) => {
                const publicKeyBase58 = base58.encode(Buffer.from(public_key, 'hex'));

                return {
                    path: address_n,
                    serializedPath: getSerializedPath(address_n),
                    publicKey: public_key,
                    publicKeyBase58,
                    displayablePublicKey: publicKeyBase58,
                };
            },
        });
    }
}
