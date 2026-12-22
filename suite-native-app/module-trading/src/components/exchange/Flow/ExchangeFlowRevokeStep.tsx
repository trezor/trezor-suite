import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { BannerInline } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { Screen, ScreenHeader } from '@suite-native/navigation';
import { selectExchangeSelectedSendAccount } from '@suite-native/trading-state';

import { ExchangeFlowApprovalFeeSelectorRow } from './ExchangeFlowApprovalFeeSelectorRow';
import { ExchangeFlowRevokeStepContent } from './ExchangeFlowRevokeStepContent';
import { ExchangeFlowScreenHeader } from './ExchangeFlowScreenHeader';
import { ExchangeFlowStepsLayout } from './ExchangeFlowStepsLayout';
import { useExchangeApprovalStep } from '../../../hooks/exchange/Approval/useExchangeApprovalStep';
import { ApprovalButton } from '../Approval/ApprovalButton';

export type ExchangeFlowRevokeStepProps = {
    shouldIncreaseLimit?: boolean;
};

const RevokeErrorScreen = () => (
    <Screen header={<ScreenHeader closeActionType="back" />}>
        <BannerInline
            title={<Translation id="moduleTrading.tradingExchangeRevokeScreen.revokeErrorAlert" />}
            intent="critical"
        />
    </Screen>
);

export const ExchangeFlowRevokeStep = ({ shouldIncreaseLimit }: ExchangeFlowRevokeStepProps) => {
    const { quote, coinSymbol, isReady, isDisabled } = useExchangeApprovalStep({
        variant: 'revoke',
    });
    const account = useSelector(selectExchangeSelectedSendAccount);

    useEffect(() => {
        if (!account) {
            console.error('No account selected for exchange revoke details');
        }
    }, [account]);

    if (!quote || !account) {
        return <RevokeErrorScreen />;
    }

    return (
        <ExchangeFlowStepsLayout
            approvalStatus={shouldIncreaseLimit ? 'needs_revoke' : 'revoke_only'}
            currentStep="revoke"
            header={<ExchangeFlowScreenHeader />}
            footer={
                <ApprovalButton
                    isReady={isReady}
                    isDisabled={isDisabled}
                    flowType={shouldIncreaseLimit ? 'revoke-and-approve' : 'revoke'}
                />
            }
        >
            <ExchangeFlowRevokeStepContent coinSymbol={coinSymbol}>
                <ExchangeFlowApprovalFeeSelectorRow accountKey={account.key} />
            </ExchangeFlowRevokeStepContent>
        </ExchangeFlowStepsLayout>
    );
};
