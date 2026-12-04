import {
    type StakingAmountBounds,
    ZERO_STAKING_AMOUNT,
    StakingAmount,
} from '@suite-common/earn-staking-common';
import { BigNumber, type BigNumberValue } from '@trezor/utils';

export { ZERO_STAKING_AMOUNT };

export const SMALLEST_STAKING_AMOUNT = StakingAmount.orThrow('1');

export const NO_STAKING_AMOUNT_BOUNDS: StakingAmountBounds = {
    min: SMALLEST_STAKING_AMOUNT,
    max: ZERO_STAKING_AMOUNT,
};

export const toStakingAmount = (value: BigNumberValue): StakingAmount =>
    StakingAmount.orThrow(new BigNumber(value).toFixed(0));

export const isPositiveStakingAmount = (amount: StakingAmount) => new BigNumber(amount).gt(0);

export const sumStakingAmounts = (amounts: readonly StakingAmount[]): StakingAmount =>
    toStakingAmount(amounts.reduce((sum, amount) => sum.plus(amount), new BigNumber(0)));
