import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { BannerInline } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { Screen, ScreenHeader } from '@suite-native/navigation';
import {
    selectExchangeFlowApprovalStatus,
    selectExchangeSelectedSendAccount,
} from '@suite-native/trading-state';

import { ExchangeFlowApprovalFeeSelectorRow } from './ExchangeFlowApprovalFeeSelectorRow';
import { ExchangeFlowApproveStepContent } from './ExchangeFlowApproveStepContent';
import { ExchangeFlowIncreaseStepContent } from './ExchangeFlowIncreaseStepContent';
import { ExchangeFlowScreenHeader } from './ExchangeFlowScreenHeader';
import { ExchangeFlowStepsLayout } from './ExchangeFlowStepsLayout';
import { useExchangeApprovalStep } from '../../../hooks/exchange/Approval/useExchangeApprovalStep';
import { getExchangeApprovalFlowStatus } from '../../../utils/exchange/exchangeFlowSteps';
import { ApprovalButton } from '../Approval/ApprovalButton';
import { LimitPicker } from '../Approval/LimitPicker';

export type ExchangeFlowApprovalStepProps = {
    shouldIncreaseLimit?: boolean;
    isAfterRevoke?: boolean;
};

export const ExchangeFlowApprovalStep = ({
    shouldIncreaseLimit,
    isAfterRevoke,
}: ExchangeFlowApprovalStepProps) => {
    const paramsApprovalStatus = getExchangeApprovalFlowStatus({
        isAfterRevoke,
        shouldIncreaseLimit,
    });
    // The status stored on quote selection covers the steps of the whole flow.
    const approvalStatus = useSelector(selectExchangeFlowApprovalStatus) ?? paramsApprovalStatus;
    const { quote, coinSymbol, isReady, isDisabled, onApprovalTypeChange } =
        useExchangeApprovalStep({ variant: 'approve', isAfterRevoke });
    const account = useSelector(selectExchangeSelectedSendAccount);

    useEffect(() => {
        if (!account) {
            console.error('No account selected for exchange approval details');
        }
    }, [account]);

    if (!quote || !account) {
        return (
            <Screen header={<ScreenHeader closeActionType="back" />}>
                <BannerInline
                    title={
                        <Translation id="moduleTrading.tradingExchangeApprovalScreen.approveErrorAlert" />
                    }
                    intent="critical"
                />
            </Screen>
        );
    }

    const limitRow = <LimitPicker onApprovalTypeChange={onApprovalTypeChange} />;
    const feeRow = <ExchangeFlowApprovalFeeSelectorRow accountKey={account.key} />;

    return (
        <ExchangeFlowStepsLayout
            approvalStatus={approvalStatus}
            currentStep="approval"
            header={<ExchangeFlowScreenHeader />}
            footer={<ApprovalButton isReady={isReady} isDisabled={isDisabled} flowType="approve" />}
        >
            {paramsApprovalStatus === 'needs_increase' ? (
                <ExchangeFlowIncreaseStepContent coinSymbol={coinSymbol} limitRow={limitRow}>
                    {feeRow}
                </ExchangeFlowIncreaseStepContent>
            ) : (
                <ExchangeFlowApproveStepContent coinSymbol={coinSymbol} limitRow={limitRow}>
                    {feeRow}
                </ExchangeFlowApproveStepContent>
            )}
        </ExchangeFlowStepsLayout>
    );
};
