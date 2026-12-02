import { type BitcoinNetworkInfo, type PROTO } from '@trezor/connect-common';

import { validateTrezorInputs, validateTrezorOutputs } from './bitcoin';
import { summarizeTransaction } from './bitcoin/summarizeTransaction';
import type { MethodMessage } from '../core/AbstractMethod';
import { AbstractMethod } from '../core/AbstractMethod';
import { getBitcoinNetworkOrThrow } from '../data/coinInfo';
import { validateParams } from './common/paramsValidator';

type Params = {
    inputs: PROTO.TxInputType[];
    outputs: PROTO.TxOutputType[];
    coinInfo: BitcoinNetworkInfo;
};

export default class DescribeTransaction extends AbstractMethod<'describeTransaction', Params> {
    constructor(message: MethodMessage<'describeTransaction'>) {
        const { payload } = message;

        validateParams(payload, [
            { name: 'coin', type: 'string', required: true },
            { name: 'inputs', type: 'array', required: true },
            { name: 'outputs', type: 'array', required: true },
        ]);

        const coinInfo = getBitcoinNetworkOrThrow(payload.coin);
        const inputs = validateTrezorInputs(payload.inputs, coinInfo);
        const outputs = validateTrezorOutputs(payload.outputs, coinInfo);

        super(message, { inputs, outputs, coinInfo });
        this.useDevice = false;
    }

    get requiredPermissions() {
        return [];
    }

    run() {
        const { inputs, outputs, coinInfo } = this.params;

        return Promise.resolve({
            type: 'final' as const,
            ...summarizeTransaction({ inputs, outputs, coinInfo }),
        });
    }
}
