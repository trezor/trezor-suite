// origin: https://github.com/trezor/connect/blob/develop/src/js/core/methods/CardanoGetPublicKey.js

import { Bundle, CardanoGetPublicKey as CardanoGetPublicKeySchema } from '@trezor/connect-common';
import { MessagesSchema as PROTO } from '@trezor/protobuf';
import { Assert } from '@trezor/schema-utils';

import type { MethodContext, MethodMessage } from '../../../core/AbstractMethod';
import { AbstractMethod } from '../../../core/AbstractMethod';
import { getMiscNetwork } from '../../../data/coinInfo';
import { getSerializedPath, validatePath } from '../../../utils/pathUtils';
import { bundlify } from '../../common/paramsValidator';
import { runBundle } from '../../common/runBundle';

interface Params {
    proto: PROTO.CardanoGetPublicKey;
    suppressBackupWarning?: boolean;
}

export default class CardanoGetPublicKey extends AbstractMethod<'cardanoGetPublicKey', Params[]> {
    hasBundle?: boolean;

    constructor(message: MethodMessage<'cardanoGetPublicKey'>) {
        const { hasBundle, payload } = bundlify(message.payload);

        // validate bundle type
        Assert(Bundle(CardanoGetPublicKeySchema), payload);

        const params = payload.bundle.map(batch => {
            const path = validatePath(batch.path, 3);
            const proto = {
                address_n: path,
                derivation_type:
                    typeof batch.derivationType !== 'undefined'
                        ? batch.derivationType
                        : PROTO.CardanoDerivationType.ICARUS_TREZOR,
                show_display: typeof batch.showOnTrezor === 'boolean' ? batch.showOnTrezor : false,
            };

            return { proto, suppressBackupWarning: batch.suppressBackupWarning };
        });

        super(message, params);

        this.hasBundle = hasBundle;
        this.confirmMissingBackup = !this.params.every(
            batch => batch.suppressBackupWarning || !batch.proto.show_display,
        );
        this.requiredDeviceCapabilities = ['Capability_Cardano'];
        this.requiredFirmwareCoins = [getMiscNetwork('ada')];
    }

    run({ sendCoreMessage }: MethodContext) {
        const cmd = this.getDevice().getCommands();

        return runBundle({
            items: this.params,
            hasBundle: this.hasBundle,
            sendCoreMessage,
            call: async ({ proto }) =>
                (await cmd.typedCall('CardanoGetPublicKey', 'CardanoPublicKey', proto)).message,
            toResult: ({ node, xpub }, { proto }) => ({
                path: proto.address_n,
                serializedPath: getSerializedPath(proto.address_n),
                publicKey: node.public_key,
                xpub,
                // Firmware before 2.6.1 shows the public key without the chain code.
                displayablePublicKey: this.getDevice().atLeast('2.6.1') ? xpub : node.public_key,
                node,
            }),
        });
    }
}
