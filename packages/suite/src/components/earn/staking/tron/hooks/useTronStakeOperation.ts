import { useWatch } from 'react-hook-form';

import {
    type StakingOperationViewModel,
    getStakingCurrentStep,
    getStakingSessionKey,
    selectStakeableStakingProductDescriptorBySymbol,
    selectStakingSession,
    useStakingAccountPosition,
    useStakingAmountBounds,
    useStakingOperation,
} from '@suite-common/earn-staking';
import {
    type StakingAmountBounds,
    type StakingProductId,
    toTronResourceOptions,
    toTronVoteOptions,
} from '@suite-common/earn-staking-common';
import { type TronFlow, getAllocatedVotesTotal, getTotalVotes } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';

import { useSelector } from '#src/hooks/suite/useSelector';
import { isStakingAmountInBounds, toStakingFormAmount } from '#src/utils/earn/stakingFormUtils';

import { type useTronStakeForm } from './useTronStakeForm';
import { parseVoteAllocations } from '../utils/voteUtils';

const NO_OPTIONS = {};

export type TronStakeOperation = StakingOperationViewModel & {
    productId: StakingProductId | null;
    amountBounds: StakingAmountBounds | null;
};

interface UseTronStakeOperationProps {
    account: Account;
    flow: TronFlow;
    form: ReturnType<typeof useTronStakeForm>;
}

// What each flow asks of the engine: a stake and an unstake name an amount and a resource, a vote
// its allocation, a withdrawal and a claim nothing. The vote that follows the freeze of a stake
// takes its allocation as the step's own input, once the freeze confirmed.
export const useTronStakeOperation = ({
    account,
    flow,
    form,
}: UseTronStakeOperationProps): TronStakeOperation => {
    const [amountValue, resourceType, voteAllocations] = useWatch({
        control: form.methods.control,
        name: ['amount', 'resourceType', 'voteAllocations'],
    });

    // A first stake has no position yet, so it runs on the product the network stakes on.
    const stakeableProductId = useSelector(
        state => selectStakeableStakingProductDescriptorBySymbol(state, account.symbol)?.id ?? null,
    );
    const { productId: positionProductId, position } = useStakingAccountPosition(account.key);
    const productId = flow === 'stake' ? stakeableProductId : positionProductId;

    const isAmountFlow = flow === 'stake' || flow === 'unstake';
    const resourceOptions = isAmountFlow ? toTronResourceOptions(resourceType) : NO_OPTIONS;

    const bounds = useStakingAmountBounds({
        accountKey: account.key,
        productId,
        operation: flow,
        options: resourceOptions,
    });
    const formAmount = toStakingFormAmount(amountValue, account.symbol);
    const amount = isAmountFlow && isStakingAmountInBounds(formAmount, bounds) ? formAmount : null;

    const votes = parseVoteAllocations(voteAllocations)
        .filter(({ count }) => count > 0)
        .map(({ address, count }) => ({ address, votes: count }));
    const hasVotes =
        votes.length > 0 &&
        getAllocatedVotesTotal(parseVoteAllocations(voteAllocations)) <= getTotalVotes(account);
    const voteOptions = hasVotes ? toTronVoteOptions(votes) : undefined;

    const isVotingAfterFreeze = useSelector(state => {
        if (flow !== 'stake' || productId === null) return false;

        const session = selectStakingSession(
            state,
            getStakingSessionKey({ accountKey: account.key, productId, operation: 'stake' }),
        );

        return session !== null && getStakingCurrentStep(session)?.id === 'vote';
    });

    const getPlanOptions = () => {
        if (isAmountFlow) return resourceOptions;

        if (flow !== 'vote') return NO_OPTIONS;

        return voteOptions ?? NO_OPTIONS;
    };

    const getIsEnabled = (): boolean => {
        switch (flow) {
            case 'stake':
                return isVotingAfterFreeze ? hasVotes : amount !== null;
            case 'unstake':
                return amount !== null;
            case 'vote':
                return hasVotes;
            case 'withdraw':
            case 'claim':
                return position?.operations.includes(flow) === true;
        }
    };

    const operation = useStakingOperation({
        accountKey: account.key,
        productId,
        operation: flow,
        amount,
        options: getPlanOptions(),
        stepOptions: isVotingAfterFreeze ? voteOptions : undefined,
        enabled: getIsEnabled(),
    });

    return { ...operation, productId, amountBounds: bounds };
};
