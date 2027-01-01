import { type ReactNode } from 'react';

import { StepCard } from './StepCard';

export type NextStepCardProps = {
    stepNumber: number;
    stepCount: number;
    title: ReactNode;
    children?: ReactNode;
    onPress?: () => void;
};

export const NextStepCard = ({
    stepNumber,
    stepCount,
    title,
    children,
    onPress,
}: NextStepCardProps) => (
    <StepCard
        variant="next"
        stepNumber={stepNumber}
        stepCount={stepCount}
        title={title}
        accessory={children}
        onPress={onPress}
    />
);
