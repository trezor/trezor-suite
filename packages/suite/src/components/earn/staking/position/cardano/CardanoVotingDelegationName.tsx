import { Translation } from '@suite/intl';
import { type VotingDelegationOption } from '@suite-common/wallet-core';

type CardanoVotingDelegationNameProps = {
    votingOption: VotingDelegationOption | undefined;
};

export const CardanoVotingDelegationName = ({ votingOption }: CardanoVotingDelegationNameProps) => {
    if (votingOption === undefined) {
        return <Translation id="TR_STAKE_NONE" />;
    }

    switch (votingOption.type) {
        case 'abstain':
            return <Translation id="TR_STAKING_VOTE_ABSTAIN" />;
        case 'no_confidence':
            return <Translation id="TR_STAKING_VOTE_NO_CONFIDENCE" />;
        case 'everstake':
            return <>Everstake</>;
        case 'another_drep':
            return <Translation id="TR_EARN_STAKING_DETAIL_CUSTOM_DREP" />;
        case 'current':
            // The account reports its own DRep, never the form's placeholder for it.
            return null;
    }
};
