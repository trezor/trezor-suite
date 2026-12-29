// origin: https://github.com/trezor/connect/blob/develop/src/js/core/methods/EthereumGetPublicKey.js
import {
    Bundle,
    type EthereumNetworkInfo,
    GetPublicKey as GetPublicKeySchema,
} from '@trezor/connect-common';
import type { MessagesSchema as PROTO } from '@trezor/protobuf';
import { Assert } from '@trezor/schema-utils';

import type { MethodContext, MethodMessage } from '../../../core/AbstractMethod';
import { AbstractMethod } from '../../../core/AbstractMethod';
import { getEthereumNetwork } from '../../../data/coinInfo';
import { getSerializedPath, validatePath } from '../../../utils/pathUtils';
import { bundlify } from '../../common/paramsValidator';
import { runBundle } from '../../common/runBundle';

type Params = {
    proto: PROTO.EthereumGetPublicKey;
    network?: EthereumNetworkInfo;
};

export default class EthereumGetPublicKey extends AbstractMethod<'ethereumGetPublicKey', Params[]> {
    hasBundle?: boolean;

    constructor(message: MethodMessage<'ethereumGetPublicKey'>) {
        const { hasBundle, payload } = bundlify(message.payload);

        // validate bundle type
        Assert(Bundle(GetPublicKeySchema), payload);

        const params = payload.bundle.map(batch => {
            const path = validatePath(batch.path, 1);
            const network = getEthereumNetwork(path);

            const proto = {
                address_n: path,
                show_display: typeof batch.showOnTrezor === 'boolean' ? batch.showOnTrezor : false,
            };

            return { proto, network };
        });

        super(message, params);

        this.requiredFirmwareCoins = params.map(({ network }) => network);
        this.hasBundle = hasBundle;
        this.requiredDeviceCapabilities = ['Capability_Ethereum'];
    }

    run({ sendCoreMessage }: MethodContext) {
        const cmd = this.getDevice().getCommands();

        return runBundle({
            items: this.params,
            hasBundle: this.hasBundle,
            sendCoreMessage,
            call: async ({ proto: { address_n, show_display } }) => {
                const { node, xpub } = await cmd.ethereumGetPublicKey({ address_n, show_display });

                return {
                    path: address_n,
                    serializedPath: getSerializedPath(address_n),
                    childNum: node.child_num,
                    xpub,
                    chainCode: node.chain_code,
                    publicKey: node.public_key,
                    fingerprint: node.fingerprint,
                    depth: node.depth,
                    displayablePublicKey: node.public_key,
                };
            },
            toResult: response => response,
        });
    }
}
