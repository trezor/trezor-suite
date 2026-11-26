// origin: https://github.com/trezor/connect/blob/develop/src/js/core/methods/GetCoinInfo.js

import type { CoinInfo, PermissionRequest } from '@trezor/connect-common';
import { GetCoinInfo as GetCoinInfoSchema } from '@trezor/connect-common/src/types/api/account/getCoinInfo';
import { Assert } from '@trezor/schema-utils';

import type { MethodMessage } from '../core/AbstractMethod';
import { AbstractMethod } from '../core/AbstractMethod';
import { getCoinInfoOrThrow, getPathCoinInfoOrThrow } from '../data/coinInfo';

type Params = { coinInfo: CoinInfo };

export default class GetCoinInfo extends AbstractMethod<'getCoinInfo', Params> {
    constructor(message: MethodMessage<'getCoinInfo'>) {
        const { payload } = message;

        Assert(GetCoinInfoSchema, payload);

        const coinInfo =
            'coin' in payload
                ? getCoinInfoOrThrow(payload.coin)
                : getPathCoinInfoOrThrow(payload.path, payload.networkType);

        const params = { coinInfo };

        super(message, params);
        this.useDevice = false;
    }

    get requiredPermissions(): PermissionRequest[] {
        return [];
    }

    run() {
        return Promise.resolve(this.params.coinInfo);
    }
}
