import { getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import {
    type ComposeActionContext,
    type ExternalOutput,
    type StakeFormState,
} from '@suite-common/wallet-types';
import {
    calculateMax,
    calculateTotal,
    convertAmountSubunitsToUnits,
    getExternalComposeOutput,
} from '@suite-common/wallet-utils';
import { type FeeLevel } from '@trezor/connect';
import {
    type PrecomposedLevels,
    type PrecomposedTransaction,
} from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import type { EstimatedFee } from '@trezor/network-solana/types';
import { BigNumber } from '@trezor/utils';

type StakingParams = {
    feeInBaseUnits: string;
    minBalanceForStakingInBaseUnits: string;
    minAmountForStakingInBaseUnits: string;
    minAmountForWithdrawalInBaseUnits: string;
};

export const calculateStakeFormTransaction = (
    availableBalance: string,
    output: ExternalOutput,
    feeLevel: FeeLevel,
    compareWithAmount = true,
    symbol: NetworkSymbol,
    stakingParams: StakingParams,
    estimatedFee?: EstimatedFee,
): PrecomposedTransaction => {
    const {
        feeInBaseUnits,
        minBalanceForStakingInBaseUnits,
        minAmountForStakingInBaseUnits,
        minAmountForWithdrawalInBaseUnits,
    } = stakingParams;

    let amount: string;
    let max: string | undefined;

    const isSendMax = output.type === 'send-max' || output.type === 'send-max-noaddress';

    if (output.amount !== undefined) {
        amount = output.amount;
    } else if (isSendMax) {
        const minAmountWithFeeInBaseUnits = new BigNumber(minBalanceForStakingInBaseUnits).plus(
            feeInBaseUnits,
        );

        if (new BigNumber(availableBalance).lt(minAmountWithFeeInBaseUnits)) {
            max = minAmountForStakingInBaseUnits;
        } else {
            max = new BigNumber(calculateMax(availableBalance, feeInBaseUnits))
                .minus(minAmountForWithdrawalInBaseUnits)
                .toString();
        }

        amount = max;
    } else {
        throw new Error('Missing amount for non send-max output');
    }

    const totalSpent = new BigNumber(calculateTotal(amount, feeInBaseUnits));

    // A failed simulation or preparation says nothing about the payer's balance.
    if (estimatedFee?.success === false) {
        return {
            type: 'error',
            error: 'TR_GENERIC_ERROR_TITLE',
            errorMessage: { id: 'TR_GENERIC_ERROR_TITLE' },
        };
    }

    if (
        new BigNumber(feeInBaseUnits).gt(availableBalance) ||
        (compareWithAmount && totalSpent.isGreaterThan(availableBalance))
    ) {
        const error = 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE';

        // errorMessage declared later
        return {
            type: 'error',
            error,
            errorMessage: {
                id: error,
                values: { networkDisplaySymbol: getNetworkDisplaySymbol(symbol) },
            },
        } as const;
    }

    const payloadData = {
        type: 'nonfinal' as const,
        totalSpent: totalSpent.toString(),
        max,
        fee: feeInBaseUnits,
        feePerByte: feeLevel.feePerUnit,
        maxFeePerGas: feeLevel.maxFeePerGas || undefined,
        maxPriorityFeePerGas: feeLevel.maxPriorityFeePerGas || undefined,
        feeLimit: feeLevel.feeLimit,
        bytes: 0,
        inputs: [],
    };

    if (output.type === 'send-max' || output.type === 'payment') {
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

export const composeStakingTransaction = (
    formValues: StakeFormState,
    formState: ComposeActionContext,
    predefinedLevels: FeeLevel[],
    calculateTransaction: (
        availableBalance: string,
        output: ExternalOutput,
        feeLevel: FeeLevel,
        compareWithAmount: boolean,
        symbol: NetworkSymbol,
        estimatedFee?: EstimatedFee,
    ) => PrecomposedTransaction,
    estimatedFee?: EstimatedFee,
    customFeeLimit?: string,
) => {
    const { account, network } = formState;
    const composeOutputs = getExternalComposeOutput(formValues, account, network);
    if (!composeOutputs) return; // no valid Output

    const { output, decimals } = composeOutputs;
    const { availableBalance } = account;

    // wrap response into PrecomposedLevels object where key is a FeeLevel label
    const wrappedResponse: PrecomposedLevels = {};
    const compareWithAmount = formValues.stakeType === 'stake';
    const response = predefinedLevels.map(level =>
        calculateTransaction(
            availableBalance,
            output,
            level,
            compareWithAmount,
            account.symbol,
            estimatedFee,
        ),
    );
    response.forEach((tx, index) => {
        const level = predefinedLevels[index];
        if (!level) return;
        const feeLabel = level.label;
        wrappedResponse[feeLabel] = tx;
    });

    // format max (calculate sends it as satoshi)
    // update errorMessage values (symbol)
    Object.entries(wrappedResponse).forEach(([_key, tx]) => {
        if (tx.type !== 'error') {
            tx.max = tx.max ? convertAmountSubunitsToUnits(tx.max, decimals) : undefined;
            tx.estimatedFeeLimit = customFeeLimit ?? tx.estimatedFeeLimit;
        }
        if (tx.type === 'error' && tx.error === 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE') {
            tx.errorMessage = {
                id: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
                values: { networkDisplaySymbol: getNetworkDisplaySymbol(network.symbol) },
            };
        }
    });

    return wrappedResponse;
};
