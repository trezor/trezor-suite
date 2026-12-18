import type { EthereumTransaction, EthereumTransactionEIP1559 } from '@trezor/connect-common';

import { fromGwei, fromIntegerString, fromWei } from './ethConverter';
import { sanitizeHex } from './ethUtils';

/** The price of a transaction in gwei, as the fee levels carry it: EIP-1559 when `maxFeePerGas` is set. */
export type EvmSignTransactionFee = {
    feePerUnit: string;
    maxFeePerGas?: string;
    maxPriorityFeePerGas?: string;
};

export type ToEvmSignTransactionParams = {
    to: string;
    value: string; // in wei
    data: string;
    gasLimit: string;
    nonce: string;
    chainId: number;
    fee: EvmSignTransactionFee;
};

export const toEvmSignTransaction = ({
    to,
    value,
    data,
    gasLimit,
    nonce,
    chainId,
    fee,
}: ToEvmSignTransactionParams): EthereumTransaction | EthereumTransactionEIP1559 => {
    const transaction = {
        to,
        value: fromWei(value).toWei('hex'),
        chainId,
        nonce: fromIntegerString(nonce).toHex(),
        gasLimit: fromIntegerString(gasLimit).toHex(),
        data: sanitizeHex(data),
    };

    if (fee.maxFeePerGas !== undefined) {
        return {
            ...transaction,
            gasPrice: undefined,
            maxFeePerGas: fromGwei(fee.maxFeePerGas).toWei('hex'),
            maxPriorityFeePerGas: fromGwei(fee.maxPriorityFeePerGas ?? '0').toWei('hex'),
        };
    }

    return {
        ...transaction,
        gasPrice: fromGwei(fee.feePerUnit).toWei('hex'),
        maxFeePerGas: undefined,
        maxPriorityFeePerGas: undefined,
    };
};
