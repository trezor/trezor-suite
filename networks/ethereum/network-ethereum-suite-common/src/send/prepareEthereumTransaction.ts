import { ERC20_TRANSFER } from '@suite-common/wallet-constants';
import type { TokenInfo } from '@trezor/blockchain-link-types';
import type { EthereumTransaction, EthereumTransactionEIP1559 } from '@trezor/connect-common';
import type { MessagesSchema as PROTO } from '@trezor/protobuf';
import { BigNumber } from '@trezor/utils';

import { fromEther, fromGwei, fromIntegerString } from '../ethConverter';
import { isEvmApprovalTx, sanitizeHex, strip } from '../ethUtils';

const convertAmountUnitsToSubunits = (amount: string, decimals: number): string => {
    try {
        const bAmount = new BigNumber(amount);
        if (bAmount.isNaN()) {
            throw new Error('Amount is not a number');
        }

        return bAmount.times(10 ** decimals).toString(10);
    } catch {
        return '-1';
    }
};

const getSerializedAmount = (amount?: string) => (amount ? fromEther(amount).toWei('hex') : '0x00');

const getSerializedErc20Transfer = (token: TokenInfo, to: string, amount: string) => {
    const erc20recipient = strip(to).padStart(64, '0');
    const tokenAmount = convertAmountUnitsToSubunits(amount, token.decimals);
    const erc20amount = fromIntegerString(tokenAmount).toHex().substring(2).padStart(64, '0');

    return `0x${ERC20_TRANSFER}${erc20recipient}${erc20amount}`;
};

export type EthTransactionData = {
    token?: TokenInfo;
    chainId: number;
    to: string;
    amount: string;
    data?: string;
    gasLimit: string;
    gasPrice?: string;
    maxFeePerGas?: string;
    maxPriorityFeePerGas?: string;
    nonce: string;
    payment_req?: PROTO.PaymentRequest;
};

export const prepareEthereumTransaction = (
    txInfo: EthTransactionData,
): EthereumTransaction | EthereumTransactionEIP1559 => {
    let result: EthereumTransaction | EthereumTransactionEIP1559;

    const commonTxData = {
        to: txInfo.to,
        value: getSerializedAmount(txInfo.amount),
        chainId: txInfo.chainId,
        nonce: fromIntegerString(txInfo.nonce).toHex(),
        gasLimit: fromIntegerString(txInfo.gasLimit).toHex(),
        payment_req: txInfo.payment_req,
    };

    if (txInfo.maxFeePerGas) {
        result = {
            ...commonTxData,
            gasPrice: undefined,
            maxFeePerGas: fromGwei(txInfo.maxFeePerGas).toWei('hex'),
            maxPriorityFeePerGas: fromGwei(txInfo.maxPriorityFeePerGas || '0').toWei('hex'),
        } satisfies EthereumTransactionEIP1559;
    } else if (txInfo.gasPrice) {
        result = {
            ...commonTxData,
            gasPrice: fromGwei(txInfo.gasPrice).toWei('hex'),
            maxFeePerGas: undefined,
            maxPriorityFeePerGas: undefined,
        } satisfies EthereumTransaction;
    } else {
        throw new Error('No gas price or maxFeePerGas and maxPriorityFeePerGas provided');
    }

    if (!txInfo.token && txInfo.data) {
        result.data = sanitizeHex(txInfo.data);
    }

    if (txInfo.token) {
        const isApprovalTx = isEvmApprovalTx(txInfo.data);

        if (txInfo.data && txInfo.data !== '0x' && !isApprovalTx) {
            result.data = sanitizeHex(txInfo.data);
        } else {
            result.data = isApprovalTx
                ? txInfo.data
                : getSerializedErc20Transfer(txInfo.token, txInfo.to, txInfo.amount);
            result.to = txInfo.token.contract;
        }
        result.value = '0x00';
    }

    return result;
};
