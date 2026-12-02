import type { PermissionRequest } from '@trezor/connect-common';
import { EthereumComposeTransaction as EthereumComposeTransactionSchema } from '@trezor/connect-common';
import { Assert } from '@trezor/schema-utils';

import type { MethodMessage } from '../../../core/AbstractMethod';
import { AbstractMethod } from '../../../core/AbstractMethod';
import { composeOutput } from '../ethereumComposeTx';

export default class EthereumComposeTransaction extends AbstractMethod<
    'ethereumComposeTransaction',
    EthereumComposeTransactionSchema
> {
    constructor(message: MethodMessage<'ethereumComposeTransaction'>) {
        const { payload } = message;

        Assert(EthereumComposeTransactionSchema, payload);

        super(message, payload);
        this.useDevice = false;
    }

    get requiredPermissions(): PermissionRequest[] {
        return [];
    }

    run() {
        const { feeLevels, ...params } = this.params;

        return Promise.resolve(feeLevels.map(feeLevel => composeOutput({ ...params, feeLevel })));
    }
}
