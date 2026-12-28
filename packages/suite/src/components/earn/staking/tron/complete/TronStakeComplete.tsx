import { type ReactNode } from 'react';

import { type StakingProductId } from '@suite-common/earn-staking-common';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { goToStakingPositionThunk } from '#src/actions/wallet/stake/goToStakingPositionThunk';
import { EarnFlowComplete } from '#src/components/earn/common/EarnFlowComplete';
import { EarnFlowFeedbackCard } from '#src/components/earn/common/EarnFlowFeedbackCard';
import { type TronFlow } from '#src/types/earn/tronStakeFlow';

interface TronStakeCompleteProps {
    account: Account;
    flow: TronFlow;
    productId: StakingProductId | null;
    heading: ReactNode;
    description: ReactNode;
    children: ReactNode;
}

export const TronStakeComplete = ({
    account,
    flow,
    productId,
    heading,
    description,
    children,
}: TronStakeCompleteProps) => {
    const { dispatch } = useServices(injectDispatch);

    const handleBackToOverview = () =>
        dispatch(goToStakingPositionThunk({ accountKey: account.key, replace: true }));

    return (
        <EarnFlowComplete
            heading={heading}
            description={description}
            onBack={handleBackToOverview}
            headingTestId="@staking/tron-complete/heading"
            descriptionTestId="@staking/tron-complete/description"
            backButtonTestId="@staking/tron-complete/back-to-overview-button"
            feedback={
                <EarnFlowFeedbackCard
                    featureTitleId="TR_EARN_STAKING"
                    context={flow}
                    feedbackContext={{ feature: 'staking', productId: productId ?? undefined }}
                />
            }
        >
            {children}
        </EarnFlowComplete>
    );
};
