import type { EthereumTransaction, EthereumTransactionEIP1559 } from '@trezor/connect-common';

import { fromGwei, fromIntegerString, fromWei } from './ethConverter';
import { sanitizeHex } from './ethUtils';

/** The price of gas in gwei: the gas price of a legacy transaction, or the EIP-1559 fee pair. */
export type EvmGasPrices =
    { gasPrice: string } | { maxFeePerGas: string; maxPriorityFeePerGas: string };

/** The rates as a fee level carries them: `maxFeePerGas` set when the level prices EIP-1559. */
export type EvmFeeLevelRates = {
    feePerUnit: string;
    maxFeePerGas?: string;
    maxPriorityFeePerGas?: string;
};

/**
 * The one place that decides between a legacy and an EIP-1559 price: the pair when the level
 * carries `maxFeePerGas`, with a missing priority fee read as zero, the gas price otherwise.
 */
export const getEvmGasPrices = ({
    feePerUnit,
    maxFeePerGas,
    maxPriorityFeePerGas,
}: EvmFeeLevelRates): EvmGasPrices =>
    maxFeePerGas === undefined
        ? { gasPrice: feePerUnit }
        : { maxFeePerGas, maxPriorityFeePerGas: maxPriorityFeePerGas ?? '0' };

export type ToEvmSignTransactionParams = {
    to: string;
    value: string; // in wei
    data: string;
    gasLimit: string;
    nonce: string;
    chainId: number;
    gasPrices: EvmGasPrices;
};

export const toEvmSignTransaction = ({
    to,
    value,
    data,
    gasLimit,
    nonce,
    chainId,
    gasPrices,
}: ToEvmSignTransactionParams): EthereumTransaction | EthereumTransactionEIP1559 => {
    const transaction = {
        to,
        value: fromWei(value).toWei('hex'),
        chainId,
        nonce: fromIntegerString(nonce).toHex(),
        gasLimit: fromIntegerString(gasLimit).toHex(),
        data: sanitizeHex(data),
    };

    if ('gasPrice' in gasPrices) {
        return {
            ...transaction,
            gasPrice: fromGwei(gasPrices.gasPrice).toWei('hex'),
            maxFeePerGas: undefined,
            maxPriorityFeePerGas: undefined,
        };
    }

    return {
        ...transaction,
        gasPrice: undefined,
        maxFeePerGas: fromGwei(gasPrices.maxFeePerGas).toWei('hex'),
        maxPriorityFeePerGas: fromGwei(gasPrices.maxPriorityFeePerGas).toWei('hex'),
    };
};
