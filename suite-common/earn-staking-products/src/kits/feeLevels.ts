import { type StakingAmount, type StakingErrorFeeLevel } from '@suite-common/earn-staking-common';
import { COMMON_PRECOMPOSE_ERRORS } from '@trezor/network-module-suite-common-types';

type GetInsufficientBalanceFeeLevelParams = {
    networkDisplaySymbol: string;
    /** What the level would cost, when the kit priced it before the balance fell short. */
    fee?: StakingAmount;
};

// The level every kit returns when the balance does not cover the transaction: the code and
// the message both fee pickers already show for it, with the symbol the message names.
export const getInsufficientBalanceFeeLevel = ({
    networkDisplaySymbol,
    fee,
}: GetInsufficientBalanceFeeLevelParams): StakingErrorFeeLevel => ({
    type: 'error',
    error: COMMON_PRECOMPOSE_ERRORS.AMOUNT_NOT_ENOUGH_CURRENCY_FEE,
    errorMessage: {
        id: COMMON_PRECOMPOSE_ERRORS.AMOUNT_NOT_ENOUGH_CURRENCY_FEE,
        values: { networkDisplaySymbol },
    },
    ...(fee === undefined ? {} : { fee }),
});
