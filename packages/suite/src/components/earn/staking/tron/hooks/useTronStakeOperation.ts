import { useState } from 'react';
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
    type StakingAmount,
    type StakingAmountBounds,
    type StakingProductId,
    toTronResourceOptions,
    toTronVoteOptions,
} from '@suite-common/earn-staking-common';
import { type Account } from '@suite-common/wallet-types';

import { useSelector } from '#src/hooks/suite/useSelector';
import { type TronFlow } from '#src/types/earn/tronStakeFlow';
import { isStakingAmountInBounds, toStakingFormAmount } from '#src/utils/earn/stakingFormUtils';

import { type useTronStakeForm } from './useTronStakeForm';
import {
    getAllocatedVotesTotal,
    getTotalVotes,
    hasTooManyRepresentatives,
    parseVoteAllocations,
} from '../utils/voteUtils';

const NO_OPTIONS = {};

export type TronStakeOperation = StakingOperationViewModel & {
    productId: StakingProductId | null;
    amountBounds: StakingAmountBounds | null;
    /** What the form asks of the engine, to tell an edit made while a submit is on its way. */
    formValuesKey: string;
};

interface UseTronStakeOperationProps {
    account: Account;
    flow: TronFlow;
    form: ReturnType<typeof useTronStakeForm>;
}

// What each flow asks of the engine: a stake and an unstake name an amount and a resource, a vote
// its allocation, a withdrawal and a claim the amount the position holds for them. The vote that
// follows the freeze of a stake takes its allocation as the step's own input, once the freeze
// confirmed.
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

    const getAmount = (): StakingAmount | null => {
        switch (flow) {
            case 'stake':
            case 'unstake':
                return isStakingAmountInBounds(formAmount, bounds) ? formAmount : null;
            case 'withdraw':
            case 'claim': {
                const positionAmount = bounds?.max ?? null;

                if (isStakingAmountInBounds(positionAmount, bounds)) {
                    return positionAmount;
                }

                return null;
            }
            case 'vote':
                return null;
        }
    };

    const amount = getAmount();

    const parsedAllocations = parseVoteAllocations(voteAllocations);
    const votes = parsedAllocations
        .filter(({ count }) => count > 0)
        .map(({ address, count }) => ({ address, votes: count }));
    const hasVotes =
        votes.length > 0 &&
        !hasTooManyRepresentatives(parsedAllocations) &&
        getAllocatedVotesTotal(parsedAllocations) <= getTotalVotes(account);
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

    const options = getPlanOptions();
    const stepOptions = isVotingAfterFreeze ? voteOptions : undefined;

    const [sentSessionId, setSentSessionId] = useState<string | null>(null);

    const operation = useStakingOperation({
        accountKey: account.key,
        productId,
        operation: flow,
        amount,
        options,
        stepOptions,
        enabled: sentSessionId === null && getIsEnabled(),
    });

    const { session } = operation;

    const isEveryStepSent =
        session?.steps.every(({ status }) => status === 'awaiting' || status === 'done') ?? false;
    const currentSentSessionId = session !== null && isEveryStepSent ? session.id : null;

    if (sentSessionId !== currentSentSessionId) {
        setSentSessionId(currentSentSessionId);
    }

    const formValuesKey = JSON.stringify({ amount, options, stepOptions });

    return { ...operation, productId, amountBounds: bounds, formValuesKey };
};
