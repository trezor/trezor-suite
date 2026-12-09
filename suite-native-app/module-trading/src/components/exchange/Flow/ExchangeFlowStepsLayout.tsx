import { type ReactNode } from 'react';

import { VStack } from '@suite-native/atoms';
import { Screen } from '@suite-native/navigation';
import { CurrentStepCard, FinishedStepCard } from '@suite-native/step-cards';
import { type ExchangeFlowApprovalStatus } from '@suite-native/trading-types';

import { ExchangeFlowNextStepCard } from './ExchangeFlowNextStepCard';
import { ExchangeFlowStepTitle } from './ExchangeFlowStepTitle';
import {
    type ExchangeFlowStep,
    getExchangeFlowStepCards,
} from '../../../utils/exchange/exchangeFlowSteps';

export type ExchangeFlowStepsLayoutProps = {
    approvalStatus: ExchangeFlowApprovalStatus;
    currentStep: ExchangeFlowStep;
    header: ReactNode;
    footer: ReactNode;
    belowCards?: ReactNode;
    children: ReactNode;
};

export const ExchangeFlowStepsLayout = ({
    approvalStatus,
    currentStep,
    header,
    footer,
    belowCards,
    children,
}: ExchangeFlowStepsLayoutProps) => {
    const { lastFinishedStep, currentStepNumber, stepCount, nextSteps } = getExchangeFlowStepCards({
        approvalStatus,
        currentStep,
    });

    return (
        <Screen header={header} footer={footer}>
            <VStack spacing="sp16" flex={1}>
                <VStack spacing={0}>
                    {!!lastFinishedStep && (
                        <FinishedStepCard
                            title={<ExchangeFlowStepTitle step={lastFinishedStep} />}
                        />
                    )}
                    <CurrentStepCard stepNumber={currentStepNumber} stepCount={stepCount}>
                        {children}
                    </CurrentStepCard>
                    {nextSteps.map(({ step, stepNumber }) => (
                        <ExchangeFlowNextStepCard
                            key={step}
                            step={step}
                            stepNumber={stepNumber}
                            stepCount={stepCount}
                        />
                    ))}
                </VStack>
                {belowCards}
            </VStack>
        </Screen>
    );
};
