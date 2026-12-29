import { Bundle, GetOwnershipId as GetOwnershipIdSchema } from '@trezor/connect-common';
import { ERRORS } from '@trezor/connect-common/src/constants';
import { getScriptType } from '@trezor/network-bitcoin/constants';
import type { MessagesSchema as PROTO } from '@trezor/protobuf';
import { Assert } from '@trezor/schema-utils';

import { bundlify } from './common/paramsValidator';
import { runBundle } from './common/runBundle';
import type { MethodContext, MethodMessage } from '../core/AbstractMethod';
import { AbstractMethod } from '../core/AbstractMethod';
import { getBitcoinNetwork } from '../data/coinInfo';
import { getSerializedPath, validatePath } from '../utils/pathUtils';

export default class GetOwnershipId extends AbstractMethod<
    'getOwnershipId',
    PROTO.GetOwnershipId[]
> {
    constructor(message: MethodMessage<'getOwnershipId'>) {
        const { hasBundle, payload } = bundlify(message.payload);

        // validate bundle type
        Assert(Bundle(GetOwnershipIdSchema), payload);

        const preprocessed = payload.bundle.map(batch => {
            const address_n = validatePath(batch.path, 1);
            const coinInfo = getBitcoinNetwork(batch.coin || address_n);
            if (batch.coin && !coinInfo) {
                throw ERRORS.TypedError('Method_UnknownCoin');
            }

            return { batch, address_n, coinInfo };
        });

        const params = preprocessed.map(({ batch, address_n, coinInfo }) => {
            const script_type = batch.scriptType || getScriptType(address_n);

            return {
                address_n,
                coin_name: coinInfo ? coinInfo.name : undefined,
                multisig: batch.multisig,
                script_type,
            };
        });

        super(message, params);

        this.requiredFirmwareCoins = preprocessed.map(({ coinInfo }) => coinInfo);
        this.hasBundle = hasBundle;
    }
    hasBundle?: boolean;

    run({ sendCoreMessage }: MethodContext) {
        const cmd = this.getDevice().getCommands();

        return runBundle({
            items: this.params,
            hasBundle: this.hasBundle,
            sendCoreMessage,
            call: async batch =>
                (await cmd.typedCall('GetOwnershipId', 'OwnershipId', batch)).message,
            toResult: (message, { address_n }) => ({
                ...message,
                path: address_n,
                serializedPath: getSerializedPath(address_n),
            }),
        });
    }
}
