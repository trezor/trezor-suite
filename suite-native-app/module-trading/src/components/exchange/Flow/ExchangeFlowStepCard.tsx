import { type ReactNode } from 'react';

import { CurrentStepCard, FinishedStepCard } from '@suite-native/step-cards';
import { exhaustive } from '@trezor/type-utils';

import { ExchangeFlowNextStepCard } from './ExchangeFlowNextStepCard';
import { ExchangeFlowStepTitle } from './ExchangeFlowStepTitle';
import { type ExchangeFlowStepCard as ExchangeFlowStepCardType } from '../../../utils/exchange/exchangeFlowSteps';

export type ExchangeFlowStepCardProps = ExchangeFlowStepCardType & {
    stepCount: number;
    children: ReactNode;
};

export const ExchangeFlowStepCard = ({
    step,
    role,
    stepNumber,
    stepCount,
    children,
}: ExchangeFlowStepCardProps) => {
    switch (role) {
        case 'hidden':
            return null;
        case 'finished':
            return <FinishedStepCard title={<ExchangeFlowStepTitle step={step} />} />;
        case 'current':
            return (
                <CurrentStepCard stepNumber={stepNumber} stepCount={stepCount}>
                    {children}
                </CurrentStepCard>
            );
        case 'next':
            return (
                <ExchangeFlowNextStepCard
                    step={step}
                    stepNumber={stepNumber}
                    stepCount={stepCount}
                />
            );
        default:
            return exhaustive(role);
    }
};
