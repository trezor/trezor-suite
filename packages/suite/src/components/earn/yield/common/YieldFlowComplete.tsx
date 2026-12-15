import { type ReactNode } from 'react';

import { gotoThunk } from '@suite/router';
import { type YieldFeedbackContext } from '@suite-common/feedback';
import { type DeviceKey } from '@suite-common/suite-types';
import { type YieldFlowType } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { EarnFlowComplete } from '#src/components/earn/common/EarnFlowComplete';
import { EarnFlowFeedbackCard } from '#src/components/earn/common/EarnFlowFeedbackCard';
import { EarnFlowStatusCard } from '#src/components/earn/common/EarnFlowStatusCard';

type YieldFlowCompleteProps = {
    deviceKey: DeviceKey | undefined;
    type: YieldFlowType;
    heading: ReactNode;
    description: ReactNode;
    feedbackContext: YieldFeedbackContext;
    children: ReactNode;
};

export const YieldFlowComplete = ({
    deviceKey,
    type,
    heading,
    description,
    feedbackContext,
    children,
}: YieldFlowCompleteProps) => {
    const { dispatch } = useServices(injectDispatch);

    const handleBackToOverview = () => dispatch(gotoThunk({ routeName: 'suite-earn' }));

    return (
        <EarnFlowComplete
            heading={heading}
            description={description}
            onBack={handleBackToOverview}
            headingTestId="@yield/flow-complete/heading"
            backButtonTestId="@yield/flow-complete/back-to-overview-button"
            feedback={
                <EarnFlowFeedbackCard
                    deviceKey={deviceKey}
                    featureTitleId="TR_EARN_DEFI_YIELD"
                    context={type}
                    feedbackContext={feedbackContext}
                />
            }
        >
            <EarnFlowStatusCard statusTestId="@yield/flow-complete/status">
                {children}
            </EarnFlowStatusCard>
        </EarnFlowComplete>
    );
};
