import { ERC20_TRANSFER } from '@suite-common/wallet-constants';
import type { TokenInfo } from '@trezor/blockchain-link-types';
import type { EthereumTransaction, EthereumTransactionEIP1559 } from '@trezor/connect-common';
import type { MessagesSchema as PROTO } from '@trezor/protobuf';
import { BigNumber } from '@trezor/utils';

import { Calldata } from '../calldata/calldata';

const GWEI_DECIMALS = 9;
const ETHER_DECIMALS = 18;

const toBN = (value: string, shift = 0): BigNumber => {
    const bn = new BigNumber(value);

    if (bn.isNaN()) throw new Error(`Value '${value}' is invalid (not a number)`);
    if (bn.isNegative()) throw new Error(`Value '${value}' is invalid (negative)`);
    if (!bn.isFinite()) throw new Error(`Value '${value}' is invalid (infinity)`);

    const shifted = bn.shiftedBy(shift);
    if (!shifted.isInteger())
        throw new Error(`Value '${value}' is invalid (more than ${shift} decimal places)`);

    return shifted;
};

const toHex = (value: BigNumber): `0x${string}` => `0x${value.toString(16)}`;

const padLeftEven = (hex: string): string => (hex.length % 2 !== 0 ? `0${hex}` : hex);

const sanitizeHex = ($hex: string): string => {
    const hex = $hex.toLowerCase().startsWith('0x') ? $hex.substring(2) : $hex;
    if (hex === '') return '';

    return `0x${padLeftEven(hex)}`;
};

const strip = (str: string): string => {
    if (str.startsWith('0x')) {
        return padLeftEven(str.substring(2, str.length));
    }

    return padLeftEven(str);
};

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

const getSerializedAmount = (amount?: string) =>
    amount ? toHex(toBN(amount, ETHER_DECIMALS)) : '0x00';

const getSerializedErc20Transfer = (token: TokenInfo, to: string, amount: string) => {
    const erc20recipient = strip(to).padStart(64, '0');
    const tokenAmount = convertAmountUnitsToSubunits(amount, token.decimals);
    const erc20amount = toHex(toBN(tokenAmount)).substring(2).padStart(64, '0');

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
        nonce: toHex(toBN(txInfo.nonce)),
        gasLimit: toHex(toBN(txInfo.gasLimit)),
        payment_req: txInfo.payment_req,
    };

    if (txInfo.maxFeePerGas) {
        result = {
            ...commonTxData,
            gasPrice: undefined,
            maxFeePerGas: toHex(toBN(txInfo.maxFeePerGas, GWEI_DECIMALS)),
            maxPriorityFeePerGas: toHex(toBN(txInfo.maxPriorityFeePerGas || '0', GWEI_DECIMALS)),
        } satisfies EthereumTransactionEIP1559;
    } else if (txInfo.gasPrice) {
        result = {
            ...commonTxData,
            gasPrice: toHex(toBN(txInfo.gasPrice, GWEI_DECIMALS)),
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
        const isApprovalTx = Calldata.evm.erc20.approve.decode(txInfo.data) !== null;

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
