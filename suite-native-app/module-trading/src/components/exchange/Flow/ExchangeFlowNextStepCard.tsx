import { NextStepCard } from '@suite-native/step-cards';

import { ExchangeFlowApprovalRequiredLock } from './ExchangeFlowApprovalRequiredLock';
import { ExchangeFlowStepTitle } from './ExchangeFlowStepTitle';
import { useExchangeApprovalRequiredAlert } from '../../../hooks/exchange/useExchangeApprovalRequiredAlert';
import { type ExchangeFlowStep } from '../../../utils/exchange/exchangeFlowSteps';

export type ExchangeFlowNextStepCardProps = {
    step: ExchangeFlowStep;
    stepNumber: number;
    stepCount: number;
};

export const ExchangeFlowNextStepCard = ({
    step,
    stepNumber,
    stepCount,
}: ExchangeFlowNextStepCardProps) => {
    const showApprovalRequiredAlert = useExchangeApprovalRequiredAlert();
    const isApprovalRequired = step === 'preview';

    return (
        <NextStepCard
            stepNumber={stepNumber}
            stepCount={stepCount}
            title={<ExchangeFlowStepTitle step={step} />}
            onPress={isApprovalRequired ? showApprovalRequiredAlert : undefined}
        >
            {isApprovalRequired && <ExchangeFlowApprovalRequiredLock />}
        </NextStepCard>
    );
};
