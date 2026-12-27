import { Translation } from '@suite/intl';
import { selectStakingProvider } from '@suite-common/earn-staking';
import { type CardanoVoteDelegation } from '@suite-common/earn-staking-common';
import { exhaustive } from '@trezor/type-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

type CardanoVotingDelegationNameProps = {
    voteDelegation: CardanoVoteDelegation | null;
};

export const CardanoVotingDelegationName = ({
    voteDelegation,
}: CardanoVotingDelegationNameProps) => {
    const providerId = voteDelegation?.kind === 'provider' ? voteDelegation.providerId : null;
    const providerName = useSelector(state =>
        providerId === null ? null : selectStakingProvider(state, providerId)?.name,
    );

    if (voteDelegation === null) {
        return <Translation id="TR_EARN_STAKING_ADA_NONE" />;
    }

    switch (voteDelegation.kind) {
        case 'abstain':
            return <Translation id="TR_EARN_STAKING_ADA_VOTE_ABSTAIN" />;
        case 'no-confidence':
            return <Translation id="TR_EARN_STAKING_ADA_VOTE_NO_CONFIDENCE" />;
        case 'provider':
            // A provider the platform does not register reads as any other DRep.
            return providerName ? (
                <>{providerName}</>
            ) : (
                <Translation id="TR_EARN_STAKING_ADA_CUSTOM_DREP" />
            );
        case 'custom':
            return <Translation id="TR_EARN_STAKING_ADA_CUSTOM_DREP" />;
        default:
            return exhaustive(voteDelegation);
    }
};
