import {
    type GetAmountBoundsParams,
    STAKING_OPERATION_ERROR_CODES,
    StakingAdapterError,
    type StakingAmountBounds,
} from '@suite-common/earn-staking-common';
import { exhaustive } from '@trezor/type-utils';

import { NO_STAKING_AMOUNT_BOUNDS } from '../../../utils/stakingAmounts';
import { getCardanoAmountBounds } from '../amountBounds';
import { getCardanoStakeAmount } from '../utils';

export const getCardanoEverstakeNativeProductAmountBounds = ({
    account,
    position,
    operation,
}: GetAmountBoundsParams): StakingAmountBounds => {
    switch (operation) {
        case 'stake': {
            const stakeAmount = getCardanoStakeAmount(account);

            return stakeAmount === null
                ? NO_STAKING_AMOUNT_BOUNDS
                : { min: stakeAmount, max: stakeAmount };
        }
        case 'unstake':
        case 'claim':
        case 'vote':
            return getCardanoAmountBounds({ position, operation });
        case 'withdraw':
        case 'redelegate':
            throw new StakingAdapterError(STAKING_OPERATION_ERROR_CODES.notSupported);
        default:
            return exhaustive(operation);
    }
};
