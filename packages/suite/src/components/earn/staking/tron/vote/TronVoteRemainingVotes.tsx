import { useWatch } from 'react-hook-form';

import { HiddenNumericalValue } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { getTotalVotes } from '@suite-common/wallet-core';
import { Text } from '@trezor/components';

import { useTronStakeContext } from '../TronStakeContext';
import { getRemainingVotes } from '../utils/voteUtils';

export const TronVoteRemainingVotes = () => {
    const { account, form } = useTronStakeContext();

    const allocations = useWatch({ control: form.methods.control, name: 'voteAllocations' });

    const totalVotes = getTotalVotes(account);
    const remainingVotes = Math.max(getRemainingVotes({ totalVotes, allocations }), 0);

    return (
        <Text
            typographyStyle="body-md"
            intent="neutral"
            priority="secondary"
            data-testid="@staking/tron-vote/remaining-votes"
        >
            <Translation
                id="TR_EARN_TRON_REMAINING_VOTES_OF_TOTAL"
                values={{
                    remaining: <HiddenNumericalValue value={remainingVotes} />,
                    total: <HiddenNumericalValue value={totalVotes} />,
                }}
            />
        </Text>
    );
};
