import {
    type GetAmountBoundsParams,
    STAKING_OPERATION_ERROR_CODES,
    StakingAdapterError,
    type StakingAmountBounds,
    type StakingProductLimits,
} from '@suite-common/earn-staking-common';
import { exhaustive } from '@trezor/type-utils';

import { getMaxStakeAmount } from '../../../utils/getMaxStakeAmount';
import { NO_STAKING_AMOUNT_BOUNDS } from '../../../utils/stakingAmounts';

export type GetEthereumLidoLiquidProductAmountBoundsParams = GetAmountBoundsParams & {
    limits: StakingProductLimits;
};

export const getEthereumLidoLiquidProductAmountBounds = ({
    account,
    position,
    operation,
    limits,
}: GetEthereumLidoLiquidProductAmountBoundsParams): StakingAmountBounds => {
    switch (operation) {
        case 'stake':
            return {
                min: limits.minStakeAmount,
                max: getMaxStakeAmount(account.balance, limits),
            };
        // In wstETH, the token a withdrawal request hands over. The queue's minimum of 100 wei of
        // stETH is worth a little less wstETH, so it holds as the minimum here too.
        case 'unstake':
            return position?.details?.kind === 'liquid-token' &&
                position.operations.includes('unstake')
                ? { min: limits.minWithdrawalAmount, max: position.details.balance }
                : NO_STAKING_AMOUNT_BOUNDS;
        // The position does not know the withdrawal requests, so it cannot bound their claim.
        case 'withdraw':
            return NO_STAKING_AMOUNT_BOUNDS;
        case 'claim':
        case 'vote':
        case 'redelegate':
            throw new StakingAdapterError(STAKING_OPERATION_ERROR_CODES.notSupported);
        default:
            return exhaustive(operation);
    }
};
