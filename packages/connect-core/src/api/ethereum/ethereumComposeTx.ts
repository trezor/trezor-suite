import type {
    EthereumComposeResult,
    EthereumComposeTransaction,
    EthereumComposedTransaction,
    FeeLevel,
    TokenInfo,
} from '@trezor/connect-common';
import { ERRORS } from '@trezor/connect-common/src/constants';
import { BigNumber, type BigNumberValue } from '@trezor/utils';

import { stripHexPrefix } from '../../utils/formatUtils';

// The calldata of an ERC-20 transfer starts with the selector of `transfer(address,uint256)`.
export const ERC20_TRANSFER = 'a9059cbb';

const toHex = (value: BigNumberValue) => `0x${new BigNumber(value).toString(16)}`;

// A fee per gas in Gwei, in wei.
const toWei = (gwei: string) => {
    const wei = new BigNumber(gwei).shiftedBy(9);
    if (!wei.isInteger() || wei.isNegative()) {
        throw ERRORS.TypedError('Method_InvalidParameter', 'Invalid fee per gas');
    }

    return wei;
};

// In wei, from the fee per gas in Gwei.
const getTotalGasCost = ({ feePerUnit, maxFeePerGas, feeLimit }: FeeLevel) => {
    const gasPrice = toWei(maxFeePerGas || feePerUnit);
    if (!feeLimit) return '0';
    const fee = gasPrice.times(feeLimit);

    return fee.isNaN() ? '0' : fee.toFixed();
};

type GetTransactionParams = Pick<FeeLevel, 'feeLimit' | 'maxFeePerGas' | 'maxPriorityFeePerGas'> & {
    address: string;
    amount: string;
    token?: TokenInfo;
    data?: string;
    feePerByte: string;
};

// What the device signs for the output, unless its gas limit is unknown.
const getTransaction = ({
    address,
    amount,
    token,
    data,
    feeLimit,
    feePerByte,
    maxFeePerGas,
    maxPriorityFeePerGas,
}: GetTransactionParams): EthereumComposedTransaction | undefined => {
    if (!feeLimit) return;

    const fees = maxFeePerGas
        ? {
              maxFeePerGas: toHex(toWei(maxFeePerGas)),
              maxPriorityFeePerGas: toHex(toWei(maxPriorityFeePerGas || '0')),
          }
        : { gasPrice: toHex(toWei(feePerByte)) };
    const transaction: EthereumComposedTransaction = {
        to: address,
        value: toHex(amount),
        gasLimit: toHex(feeLimit),
        data: data || undefined,
        ...fees,
    };

    // A token moves by a call of its contract: its transfer, or an approval given as the calldata.
    if (token) {
        if (!data || data === '0x') {
            const recipient = stripHexPrefix(address).padStart(64, '0');
            const tokenAmount = new BigNumber(amount).toString(16).padStart(64, '0');
            transaction.data = `0x${ERC20_TRANSFER}${recipient}${tokenAmount}`;
            transaction.to = token.contract;
        } else if (stripHexPrefix(data).startsWith('095ea7b3')) {
            transaction.to = token.contract;
        }
        transaction.value = '0x00';
    }

    return transaction;
};

type ComposeOutputParams = Omit<EthereumComposeTransaction, 'feeLevels'> & {
    feeLevel: FeeLevel;
};

// The transaction of the output at the fee level, or why the account cannot afford it.
export const composeOutput = ({
    output,
    feeLevel,
    token,
    account,
    reserve,
    data,
}: ComposeOutputParams): EthereumComposeResult => {
    let amount: string;
    let max: string | undefined;

    const totalGasCostInWei = getTotalGasCost(feeLevel);

    const availableTokenBalance = token ? account?.tokenBalance : undefined;

    const isSendMax = output.type === 'send-max' || output.type === 'send-max-noaddress';

    const consumesEntireFee =
        isSendMax && !token && feeLevel.label !== 'custom' && !!feeLevel.maxFeePerGas;

    if (isSendMax) {
        max =
            availableTokenBalance ||
            BigNumber.maximum(
                new BigNumber(account?.availableBalance ?? 0).minus(totalGasCostInWei),
                0,
            ).toFixed();

        if (reserve && !token) {
            max = BigNumber.maximum(new BigNumber(max).minus(reserve), 0).toFixed();
        }

        amount = max;
    } else {
        amount = output.amount;
    }

    // total ETH spent (amount + fee), in ERC20 only fee
    const total = new BigNumber(token ? '0' : amount).plus(totalGasCostInWei);
    const totalSpent = total.isNaN() ? new BigNumber(0) : total;

    if (account && totalSpent.isGreaterThan(account.availableBalance)) {
        if (token) {
            return { type: 'error', error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE_WITH_ETH_AMOUNT' };
        }

        const error = new BigNumber(amount).isLessThanOrEqualTo(account.availableBalance)
            ? 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE'
            : 'AMOUNT_IS_NOT_ENOUGH';

        return { type: 'error', error };
    }

    // validate if token balance is not 0 or lower than amount
    if (
        availableTokenBalance &&
        (availableTokenBalance === '0' || new BigNumber(amount).gt(availableTokenBalance))
    ) {
        return { type: 'error', error: 'AMOUNT_IS_NOT_ENOUGH' };
    }

    const payloadData = {
        type: 'nonfinal' as const,
        totalSpent: token ? amount : totalSpent.toString(),
        max,
        fee: totalGasCostInWei,
        maxFeePerGas: feeLevel.maxFeePerGas,
        maxPriorityFeePerGas: consumesEntireFee
            ? feeLevel.maxFeePerGas
            : feeLevel.maxPriorityFeePerGas,
        feePerByte: feeLevel.feePerUnit,
        feeLimit: feeLevel.feeLimit,
        token,
        bytes: 0, // TODO: calculate
        inputs: [],
    };

    if ('address' in output) {
        return {
            ...payloadData,
            type: 'final',
            // compatibility with BTC PrecomposedTransaction from @trezor/connect
            inputs: [],
            outputsPermutation: [0],
            outputs: [
                {
                    address: output.address,
                    amount,
                    script_type: 'PAYTOADDRESS',
                },
            ],
            transaction: getTransaction({ ...payloadData, address: output.address, amount, data }),
        };
    }

    return payloadData;
};
