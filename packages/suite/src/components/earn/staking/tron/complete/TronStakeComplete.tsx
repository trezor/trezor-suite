import { type ReactNode } from 'react';

import { type StakingProductId } from '@suite-common/earn-staking-common';
import { type TronFlow } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { goToStakingPositionThunk } from '#src/actions/wallet/stake/goToStakingPositionThunk';
import { EarnFlowComplete } from '#src/components/earn/common/EarnFlowComplete';
import { EarnFlowFeedbackCard } from '#src/components/earn/common/EarnFlowFeedbackCard';

import { useTronStakeContext } from '../TronStakeContext';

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
    const { actions } = useTronStakeContext();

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
                !actions.isRegionRestricted && (
                    <EarnFlowFeedbackCard
                        featureTitleId="TR_EARN_STAKING"
                        context={flow}
                        feedbackContext={{ feature: 'staking', productId: productId ?? undefined }}
                    />
                )
            }
        >
            {children}
        </EarnFlowComplete>
    );
};
