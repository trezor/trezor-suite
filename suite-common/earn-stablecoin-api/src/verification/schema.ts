import { Number, String, Unknown, object, optional, record, union } from '@evolu/common';

import { EvmHexString } from '@suite-common/schemas/src/evm';

// The API may add transaction fields that signing does not read.
const UnsignedEvmTransactionForSigning = object(
    {
        from: EvmHexString,
        to: EvmHexString,
        data: EvmHexString,
        chainId: Number,
        gasLimit: EvmHexString,
        nonce: union(Number, EvmHexString),
        type: optional(Number),
        value: optional(EvmHexString),
        gasPrice: optional(EvmHexString),
        maxFeePerGas: optional(EvmHexString),
        maxPriorityFeePerGas: optional(EvmHexString),
    },
    record(String, Unknown),
);

const toEvmHexNonce = (nonce: number | EvmHexString): EvmHexString =>
    typeof nonce === 'number' ? `0x${nonce.toString(16)}` : nonce;

export const parseUnsignedEvmTransactionForSigning = (raw: unknown) => {
    if (typeof raw !== 'string') {
        return null;
    }

    try {
        const result = UnsignedEvmTransactionForSigning.fromUnknown(JSON.parse(raw));

        return result.ok ? { ...result.value, nonce: toEvmHexNonce(result.value.nonce) } : null;
    } catch {
        return null;
    }
};
