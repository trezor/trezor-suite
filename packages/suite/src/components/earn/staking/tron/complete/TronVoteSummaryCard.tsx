import { useWatch } from 'react-hook-form';

import { Card, Column } from '@trezor/components';

import { EarnFlowStatusCard } from '#src/components/earn/common/EarnFlowStatusCard';

import { useTronStakeContext } from '../TronStakeContext';
import { parseVoteCount } from '../utils/voteUtils';
import { TronVoteAllocationTable } from '../vote/TronVoteAllocationTable';

export const TronVoteSummaryCard = () => {
    const { form, representatives } = useTronStakeContext();

    const voteAllocations = useWatch({ control: form.methods.control, name: 'voteAllocations' });
    const allocations = voteAllocations.filter(({ votes }) => (parseVoteCount(votes) ?? 0) > 0);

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
