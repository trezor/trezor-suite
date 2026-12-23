import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite-native/intl';
import { selectExchangeSelectedSendAccount } from '@suite-native/trading-state';

import { ExchangeFlowApprovalFeeSelectorRow } from './ExchangeFlowApprovalFeeSelectorRow';
import { ExchangeFlowApproveStepContent } from './ExchangeFlowApproveStepContent';
import { ExchangeFlowIncreaseStepContent } from './ExchangeFlowIncreaseStepContent';
import { ExchangeFlowStepError } from './ExchangeFlowStepError';
import { useExchangeApprovalStep } from '../../../hooks/exchange/Approval/useExchangeApprovalStep';
import { useExchangeFlowFooter } from '../../../hooks/exchange/useExchangeFlowFooter';
import { getExchangeApprovalFlowStatus } from '../../../utils/exchange/exchangeFlowSteps';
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
    const { quote, coinSymbol, isReady, isDisabled, onApprovalTypeChange } =
        useExchangeApprovalStep({ variant: 'approve', isAfterRevoke });
    const account = useSelector(selectExchangeSelectedSendAccount);
    const isStepAvailable = !!quote && !!account;

    useExchangeFlowFooter(
        isStepAvailable
            ? { type: 'approval', isReady, isDisabled, flowType: 'approve' }
            : undefined,
    );

    useEffect(() => {
        if (!account) {
            console.error('No account selected for exchange approval details');
        }
    }, [account]);

    if (!quote || !account) {
        return (
            <ExchangeFlowStepError
                title={
                    <Translation id="moduleTrading.tradingExchangeApprovalScreen.approveErrorAlert" />
                }
            />
        );
    }

    const limitRow = <LimitPicker onApprovalTypeChange={onApprovalTypeChange} />;
    const feeRow = <ExchangeFlowApprovalFeeSelectorRow accountKey={account.key} />;

    return paramsApprovalStatus === 'needs_increase' ? (
        <ExchangeFlowIncreaseStepContent coinSymbol={coinSymbol} limitRow={limitRow}>
            {feeRow}
        </ExchangeFlowIncreaseStepContent>
    ) : (
        <ExchangeFlowApproveStepContent coinSymbol={coinSymbol} limitRow={limitRow}>
            {feeRow}
        </ExchangeFlowApproveStepContent>
    );
};
