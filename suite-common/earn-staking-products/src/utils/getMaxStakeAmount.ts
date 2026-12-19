import type {
    StakingAmount,
    StakingFeeLevels,
    StakingProductLimits,
} from '@suite-common/earn-staking-common';
import { BigNumber, typedObjectTransformValues } from '@trezor/utils';

import { toStakingAmount } from './stakingAmounts';

// The legacy getMaxStakeAmount formula: keep the fee buffer, or above the minimum
// balance keep only the withdrawal reserve, never more than the product maximum.
export const getMaxStakeAmount = (balance: string, limits: StakingProductLimits): StakingAmount => {
    const balanceMinusFeeBuffer = BigNumber.max(
        new BigNumber(balance).minus(limits.feeBufferBalance),
        0,
    );
    const maxAmount = balanceMinusFeeBuffer.gt(limits.minBalanceForStaking)
        ? BigNumber.max(new BigNumber(balance).minus(limits.minWithdrawalAmount), 0)
        : balanceMinusFeeBuffer;

    return toStakingAmount(BigNumber.min(maxAmount, limits.maxStakeAmount));
};

type GetMaxStakeAmountAfterFeeParams = {
    availableBalance: string;
    fee: string;
    limits: StakingProductLimits;
};

export const getMaxStakeAmountAfterFee = ({
    availableBalance,
    fee,
    limits,
}: GetMaxStakeAmountAfterFeeParams): StakingAmount => {
    const balanceAfterFee = new BigNumber(availableBalance).minus(fee);

    if (balanceAfterFee.lt(limits.minBalanceForStaking)) {
        return limits.minStakeAmount;
    }

    return toStakingAmount(
        BigNumber.min(balanceAfterFee.minus(limits.minWithdrawalAmount), limits.maxStakeAmount),
    );
};

type WithMaxStakeAmountsParams = {
    feeLevels: StakingFeeLevels;
    availableBalance: string;
    limits: StakingProductLimits;
};

// A level the balance cannot pay keeps its fee, so it gets a max too: the form composes that
// amount again, as Max from the amount bounds leaves nothing for the fee.
export const withMaxStakeAmounts = ({
    feeLevels,
    availableBalance,
    limits,
}: WithMaxStakeAmountsParams): StakingFeeLevels =>
    typedObjectTransformValues(feeLevels, level =>
        level?.fee === undefined
            ? level
            : {
                  ...level,
                  max: getMaxStakeAmountAfterFee({ availableBalance, fee: level.fee, limits }),
              },
    );
