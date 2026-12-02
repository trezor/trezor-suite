import type {
    EthereumComposeResult,
    EthereumComposeTransaction,
    FeeLevel,
} from '@trezor/connect-common';
import { ERRORS } from '@trezor/connect-common/src/constants';
import { BigNumber } from '@trezor/utils';

// In wei, from the fee per gas in Gwei.
const getTotalGasCost = ({ feePerUnit, maxFeePerGas, feeLimit }: FeeLevel) => {
    const gasPrice = new BigNumber(maxFeePerGas || feePerUnit).shiftedBy(9);
    if (!gasPrice.isInteger() || gasPrice.isNegative()) {
        throw ERRORS.TypedError('Method_InvalidParameter', 'Invalid fee per gas');
    }
    if (!feeLimit) return '0';
    const fee = gasPrice.times(feeLimit);

    return fee.isNaN() ? '0' : fee.toFixed();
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
        };
    }

    return payloadData;
};
