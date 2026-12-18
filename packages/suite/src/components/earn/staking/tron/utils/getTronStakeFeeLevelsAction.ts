import {
    type TronStakeStepId,
    composeTronClaimFeeLevelsThunk,
    composeTronFreezeFeeLevelsThunk,
    composeTronUnstakeFeeLevelsThunk,
    composeTronVoteFeeLevelsThunk,
    composeTronWithdrawFeeLevelsThunk,
} from '@suite-common/wallet-core';
import { type Account, type TronResourceType } from '@suite-common/wallet-types';
import { exhaustive } from '@trezor/type-utils';
import { BigNumber } from '@trezor/utils';

import { parseVoteAllocations } from './voteUtils';
import { type TronVoteFormAllocation } from '../hooks/useTronStakeForm';

type GetTronStakeFeeLevelsActionParams = {
    account: Account;
    step: TronStakeStepId;
    amount: string;
    resourceType: TronResourceType;
    voteAllocations: TronVoteFormAllocation[] | undefined;
};

const isPositiveAmount = (amount: string) => {
    const value = new BigNumber(amount);

    return value.isFinite() && value.gt(0);
};

export const getTronStakeFeeLevelsAction = ({
    account,
    step,
    amount,
    resourceType,
    voteAllocations,
}: GetTronStakeFeeLevelsActionParams) => {
    switch (step) {
        case 'freeze':
            return isPositiveAmount(amount)
                ? composeTronFreezeFeeLevelsThunk({ account, amount, resourceType })
                : undefined;
        case 'unstake':
            return isPositiveAmount(amount)
                ? composeTronUnstakeFeeLevelsThunk({ account, amount, resourceType })
                : undefined;
        case 'vote': {
            const allocations = parseVoteAllocations(voteAllocations ?? []);

            return allocations.length > 0
                ? composeTronVoteFeeLevelsThunk({ account, allocations })
                : undefined;
        }
        case 'withdraw':
            return composeTronWithdrawFeeLevelsThunk({ account });
        case 'claim':
            return composeTronClaimFeeLevelsThunk({ account });
        case 'complete':
            return undefined;
        default:
            return exhaustive(step);
    }
};
