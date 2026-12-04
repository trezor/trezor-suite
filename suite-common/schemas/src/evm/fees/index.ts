import { String, Unknown, literal, object, optional, record, union } from '@evolu/common';

import { EvmHexString } from '../general';

// The fee may carry more fields than the ones read here.
const EvmFeeHex = union(
    object(
        {
            type: literal('eip1559'),
            maxFeePerGas: EvmHexString,
            maxPriorityFeePerGas: EvmHexString,
            gasLimit: EvmHexString,
            baseFeePerGas: EvmHexString,
        },
        record(String, Unknown),
    ),
    object(
        {
            type: literal('legacy'),
            gasPrice: EvmHexString,
            gasLimit: EvmHexString,
        },
        record(String, Unknown),
    ),
);

export type EvmFeeHex = typeof EvmFeeHex.Output;
type EvmFeeHexType<Type extends EvmFeeHex['type']> = Extract<EvmFeeHex, { type: Type }>;

/**
 * EVM gas params expressed in Gwei (decimal strings), as stored in RBF transaction params.
 */
export const EvmGasParamsGwei = object({
    gasPrice: optional(String),
    maxFeePerGas: optional(String),
    maxPriorityFeePerGas: optional(String),
});

export type EvmGasParamsGwei = typeof EvmGasParamsGwei.Output;

/**
 * Sort out fee fields based on the tx type (legacy vs EIP1559)
 */
export function parseEvmFeeHex(raw: unknown) {
    const result = EvmFeeHex.fromUnknown(raw);

    return result.ok ? result.value : null;
}

/**
 * Remove tx type and put all fee fields on the same level for easier form handling
 */
export function flattenEvmFees(fee: EvmFeeHex) {
    const result: {
        gasLimit: EvmFeeHex['gasLimit'];
        gasPrice?: EvmFeeHexType<'legacy'>['gasPrice'];
        maxFeePerGas?: EvmFeeHexType<'eip1559'>['maxFeePerGas'];
        maxPriorityFeePerGas?: EvmFeeHexType<'eip1559'>['maxPriorityFeePerGas'];
        baseFeePerGas?: EvmFeeHexType<'eip1559'>['baseFeePerGas'];
    } = {
        gasLimit: fee.gasLimit,
    };

    switch (fee.type) {
        case 'eip1559':
            Object.assign(result, {
                maxFeePerGas: fee.maxFeePerGas,
                maxPriorityFeePerGas: fee.maxPriorityFeePerGas,
                baseFeePerGas: fee.baseFeePerGas,
            });
            break;
        case 'legacy':
            Object.assign(result, {
                gasPrice: fee.gasPrice,
            });
            break;
    }

    return result;
}
