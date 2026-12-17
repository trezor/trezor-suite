import {
    STAKING_PRODUCT_ERROR_CODES,
    type SignStepParams,
    type SignedStakingStep,
    StakingAdapterError,
    type StakingPosition,
    type StakingProductAdapter,
} from '@suite-common/earn-staking-common';
import { exhaustive } from '@trezor/type-utils';
import { BigNumber } from '@trezor/utils';

import { toWholeVotes } from './options';
import { type TronStepPayload, parseTronStepPayload } from './types';
import {
    getTronClaimableReward,
    getTronUnstakableAmount,
    getTronVotingPower,
    getTronWithdrawableAmount,
    isTronUnstakeLimitReached,
} from './utils';
import { signTronContract } from '../../../kits/tron/sign';
import {
    type TronKitDeps,
    type TronUnsignedTx,
    parseTronUnsignedTx,
} from '../../../kits/tron/types';

type IsTronStepCurrentParams = {
    payload: TronStepPayload;
    unsignedTx: TronUnsignedTx;
    composedAmount: string | undefined;
    position: StakingPosition | null;
};

// What the composed contract assumed of the account, checked again on the account
// as it stands before the device: the frozen amount it unfreezes, the voting power
// it allocates, and what a withdrawal or a claim brings in, which the review showed.
const getStaleCode = ({
    payload,
    unsignedTx,
    composedAmount,
    position,
}: IsTronStepCurrentParams): string | null => {
    switch (payload.kind) {
        case 'freeze':
            return null;
        case 'unstake': {
            const frozen = getTronUnstakableAmount(position, payload.resource);

            return frozen !== null &&
                new BigNumber(payload.amount).lte(frozen) &&
                !isTronUnstakeLimitReached(position)
                ? null
                : STAKING_PRODUCT_ERROR_CODES.composedStepStale;
        }
        case 'vote': {
            const votingPower = getTronVotingPower(position);
            const { contract } = unsignedTx;
            const votes =
                contract.type === 'VoteWitnessContract'
                    ? contract.parameter.value.votes.reduce((sum, { count }) => sum + count, 0)
                    : null;

            return votingPower !== null && votes !== null && votes <= toWholeVotes(votingPower)
                ? null
                : STAKING_PRODUCT_ERROR_CODES.composedStepStale;
        }
        case 'withdraw': {
            const withdrawable = getTronWithdrawableAmount(position);

            if (withdrawable === null) {
                return STAKING_PRODUCT_ERROR_CODES.composedStepStale;
            }

            return withdrawable === composedAmount
                ? null
                : STAKING_PRODUCT_ERROR_CODES.withdrawAmountChanged;
        }
        case 'claim':
            return getTronClaimableReward(position) === null
                ? STAKING_PRODUCT_ERROR_CODES.composedStepStale
                : null;
        default:
            return exhaustive(payload);
    }
};

export type SignTronNativeStepParams = SignStepParams & {
    getPosition: StakingProductAdapter['getPosition'];
};

export const signTronNativeStep = (
    {
        getPosition,
        account,
        step,
        transactions,
        productInfo,
        composedStep,
        runOnDevice,
    }: SignTronNativeStepParams,
    deps: TronKitDeps,
): Promise<SignedStakingStep> => {
    const staleCode = getStaleCode({
        payload: parseTronStepPayload(step),
        unsignedTx: parseTronUnsignedTx(composedStep.unsignedTx),
        composedAmount: composedStep.outputs[0]?.amount,
        position: getPosition({ account, productInfo, transactions }),
    });

    if (staleCode !== null) {
        return Promise.reject(new StakingAdapterError(staleCode, { isAccountStale: true }));
    }

    return signTronContract({ account, composedStep, runOnDevice }, deps);
};
