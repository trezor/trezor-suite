import { type ReactNode } from 'react';

import { StepCard } from './StepCard';

export type FinishedStepCardProps = {
    title: ReactNode;
};

export const FinishedStepCard = ({ title }: FinishedStepCardProps) => (
    <StepCard variant="finished" title={title} />
);
