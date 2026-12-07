import { TrezorBlockchain } from '@trezor/blockchain-core';
import { asCoinSymbol } from '@trezor/connect-common';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { type EstimateFeeLevel } from './types';

type ContractCallFeeResult = EstimateFeeLevel | { error: string };
type EstimateContractCallFeeLevelParams = {
    symbol: NetworkSymbol;
    identity: string | undefined;
    from: string;
    to: string;
    data: string;
};

export const estimateContractCallFeeLevel = async ({
    symbol,
    identity,
    from,
    to,
    data,
}: EstimateContractCallFeeLevelParams): Promise<ContractCallFeeResult> => {
    const estimatedFee = await TrezorBlockchain.estimateFee({
        coin: asCoinSymbol(symbol),
        identity,
        request: {
            blocks: [1],
            specific: { from, to, value: '0x0', data: `0x${data}` },
        },
    });

    if (!estimatedFee.success) {
        return { error: estimatedFee.error.message };
    }

    const [firstLevel] = estimatedFee.payload.levels;

    if (!firstLevel) {
        return { error: 'No fee level returned from backend.' };
    }

    return firstLevel;
};
