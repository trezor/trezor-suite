import { calculateTotalGasCost } from '@suite-common/wallet-utils';
import { type FeeLevel } from '@trezor/connect';
import { fromGwei } from '@trezor/network-ethereum-suite-common';
import {
    type PrecomposedTransaction,
    isFinalPrecomposedTransaction,
} from '@trezor/network-module-suite-common-types';
import { BigNumber } from '@trezor/utils';

type GetStakingCustomFeePreviewParams = {
    pricedLevel: PrecomposedTransaction | undefined;
    customFeeLevel: FeeLevel;
    availableBalance: string;
};

export const getStakingCustomFeePreview = ({
    pricedLevel,
    customFeeLevel,
    availableBalance,
}: GetStakingCustomFeePreviewParams): PrecomposedTransaction | undefined => {
    if (!isFinalPrecomposedTransaction(pricedLevel)) return undefined;

    const estimatedFeeLimit = pricedLevel.estimatedFeeLimit ?? pricedLevel.feeLimit;
    const feeLimit = customFeeLevel.feeLimit || estimatedFeeLimit;

    if (!feeLimit) return undefined;

    const gasPrice = customFeeLevel.maxFeePerGas ?? customFeeLevel.feePerUnit;
    const fee = calculateTotalGasCost(fromGwei(gasPrice).toWei(), feeLimit);
    const totalSpent = new BigNumber(pricedLevel.totalSpent).minus(pricedLevel.fee).plus(fee);

    if (totalSpent.gt(availableBalance)) {
        return { type: 'error', error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE' };
    }

    return {
        ...pricedLevel,
        fee,
        totalSpent: totalSpent.toFixed(),
        feePerByte: customFeeLevel.feePerUnit,
        feeLimit,
        estimatedFeeLimit,
        maxFeePerGas: customFeeLevel.maxFeePerGas,
        maxPriorityFeePerGas: customFeeLevel.maxPriorityFeePerGas,
    };
};
