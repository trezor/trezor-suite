import { Card, Column } from '@trezor/components';

import { EarnFlowStatusCard } from '#src/components/earn/common/EarnFlowStatusCard';

import { useTronStakeContext } from '../TronStakeContext';
import { parseVoteCount } from '../utils/voteUtils';
import { TronVoteAllocationTable } from '../vote/TronVoteAllocationTable';

export const TronVoteSummaryCard = () => {
    // React Compiler: `getValues` keeps one identity for the form's whole life, so a compiled
    // render-time read of it freezes on the first render. Remove once these reads move to
    // `useWatch` or out of render.
    'use no memo';

    const { form, representatives } = useTronStakeContext();

    const allocations = form.methods
        .getValues('voteAllocations')
        .filter(({ votes }) => (parseVoteCount(votes) ?? 0) > 0);

    return (
        <Column gap={16} alignItems="stretch">
            <EarnFlowStatusCard data-testid="@staking/tron-complete/summary-card" />

            <Card paddingType="none" data-testid="@staking/tron-complete/vote-allocations">
                <TronVoteAllocationTable
                    allocations={allocations}
                    representatives={representatives.data}
                />
            </Card>
        </Column>
    );
};
