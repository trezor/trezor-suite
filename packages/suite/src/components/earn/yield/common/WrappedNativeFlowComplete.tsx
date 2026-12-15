import { type ReactNode } from 'react';

import { injectDesktopAnalytics } from '@suite/analytics';
import { events } from '@suite-common/analytics';
import { type DeviceKey } from '@suite-common/suite-types';
import { type WrappedNativeFlowType } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';

import { EarnFlowComplete } from '#src/components/earn/common/EarnFlowComplete';
import { EarnFlowFeedbackCard } from '#src/components/earn/common/EarnFlowFeedbackCard';
import { EarnFlowStatusCard } from '#src/components/earn/common/EarnFlowStatusCard';

import { useNavigateToAccountTokens } from './useNavigateToAccountTokens';

type WrappedNativeFlowCompleteProps = {
    account: Account;
    deviceKey: DeviceKey | undefined;
    flow: WrappedNativeFlowType;
    tokenSymbol: string;
    heading: ReactNode;
    description: ReactNode;
    children: ReactNode;
};

export const WrappedNativeFlowComplete = ({
    account,
    deviceKey,
    flow,
    tokenSymbol,
    heading,
    description,
    children,
}: WrappedNativeFlowCompleteProps) => {
    const { analytics } = useServices(injectDesktopAnalytics);
    const navigateToOverview = useNavigateToAccountTokens(account);

    const handleBackToOverview = () => {
        analytics.report({
            type: events.yieldNavigateEvent.name,
            payload: {
                action: 'continue',
                from: flow === 'wrap' ? 'wrap-form' : 'unwrap-form',
                to: 'account-detail',
                networkSymbol: account.symbol,
            },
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
                    deviceKey={deviceKey}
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
