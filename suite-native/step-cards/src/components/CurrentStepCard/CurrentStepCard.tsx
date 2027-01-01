import { type PropsWithChildren } from 'react';

import { StepCard } from '../StepCard';

export type CurrentStepCardProps = PropsWithChildren<{
    stepNumber: number;
    stepCount: number;
}>;

export const CurrentStepCard = ({ stepNumber, stepCount, children }: CurrentStepCardProps) => (
    <StepCard variant="current" stepNumber={stepNumber} stepCount={stepCount}>
        {children}
    </StepCard>
);
