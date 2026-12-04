import { Translation } from '@suite/intl';
import { selectStakingProvider } from '@suite-common/earn-staking';
import { type CardanoVote } from '@suite-common/earn-staking-common';
import { exhaustive } from '@trezor/type-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

type CardanoVotingDelegationNameProps = {
    vote: CardanoVote | null;
};

export const CardanoVotingDelegationName = ({ vote }: CardanoVotingDelegationNameProps) => {
    const providerId = vote?.kind === 'provider' ? vote.providerId : null;
    const providerName = useSelector(state =>
        providerId === null ? null : selectStakingProvider(state, providerId)?.name,
    );

    if (vote === null) {
        return <Translation id="TR_STAKE_NONE" />;
    }

    switch (vote.kind) {
        case 'abstain':
            return <Translation id="TR_STAKING_VOTE_ABSTAIN" />;
        case 'no-confidence':
            return <Translation id="TR_STAKING_VOTE_NO_CONFIDENCE" />;
        case 'provider':
            // A provider the platform does not register reads as any other DRep.
            return providerName ? (
                <>{providerName}</>
            ) : (
                <Translation id="TR_EARN_STAKING_DETAIL_CUSTOM_DREP" />
            );
        case 'drep':
            return <Translation id="TR_EARN_STAKING_DETAIL_CUSTOM_DREP" />;
        default:
            return exhaustive(vote);
    }
};
