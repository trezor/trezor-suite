import { type ReactNode } from 'react';

import { type WrappedNativeFlowType } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';

import { EarnFlowComplete } from '#src/components/earn/common/EarnFlowComplete';
import { EarnFlowFeedbackCard } from '#src/components/earn/common/EarnFlowFeedbackCard';
import { EarnFlowStatusCard } from '#src/components/earn/common/EarnFlowStatusCard';

import { useNavigateToAccountTokens } from './useNavigateToAccountTokens';
import { useReportYieldNavigation } from '../hooks/useReportYieldNavigation';

type WrappedNativeFlowCompleteProps = {
    account: Account;
    flow: WrappedNativeFlowType;
    tokenSymbol: string;
    heading: ReactNode;
    description: ReactNode;
    children: ReactNode;
};

export const WrappedNativeFlowComplete = ({
    account,
    flow,
    tokenSymbol,
    heading,
    description,
    children,
}: WrappedNativeFlowCompleteProps) => {
    const reportYieldNavigation = useReportYieldNavigation();
    const navigateToOverview = useNavigateToAccountTokens(account);

    const handleBackToOverview = () => {
        reportYieldNavigation({
            action: 'continue',
            from: flow === 'wrap' ? 'wrap-form' : 'unwrap-form',
            to: 'account-detail',
            networkSymbol: account.symbol,
        });
        navigateToOverview();
    };

    return (
        <EarnFlowComplete
            heading={heading}
            description={description}
            onBack={handleBackToOverview}
            feedback={
                <EarnFlowFeedbackCard
                    featureTitleId="TR_EARN_DEFI_YIELD"
                    context={flow}
                    feedbackContext={{
                        feature: 'yield',
                        networkSymbol: account.symbol,
                        tokenSymbols: [tokenSymbol],
                    }}
                />
            }
        >
            <EarnFlowStatusCard>{children}</EarnFlowStatusCard>
        </EarnFlowComplete>
    );
};
