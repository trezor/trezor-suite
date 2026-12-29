import { useState } from 'react';

import {
    type RootStackParamList,
    type RootStackRoutes,
    type StackProps,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectGetState } from '@trezor/redux-utils';

import { StakingSessionReviewContent } from '../../components/staking/StakingSessionReviewContent';
import { StakingTransactionDataReviewContent } from '../../components/staking/StakingTransactionDataReviewContent';
import { selectStakingFlowSession } from '../../utils/staking/stakingFlow';

type StakingTransactionDataReviewScreenProps = StackProps<
    RootStackParamList,
    RootStackRoutes.StakingTransactionDataReview
>;

export const StakingTransactionDataReviewScreen = ({
    route,
}: StakingTransactionDataReviewScreenProps) => {
    const { accountKey, stakeType, amount } = route.params;
    const { getState } = useServices(injectGetState);

    // Until every staking form prepares its operation with the engine: a form that did left a
    // session for this review, and one that did not left its transaction in the send form state.
    const [hasSession] = useState(
        () => selectStakingFlowSession(getState(), accountKey, stakeType) !== null,
    );

    if (hasSession) {
        return <StakingSessionReviewContent accountKey={accountKey} stakeType={stakeType} />;
    }

    return (
        <StakingTransactionDataReviewContent
            accountKey={accountKey}
            amount={amount}
            stakeType={stakeType}
        />
    );
};
