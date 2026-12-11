import { type PropsWithChildren } from 'react';

import { Box, Card } from '@suite-native/atoms';

import { StepCardStepper } from '../general/StepCardStepper';

export type CurrentStepCardProps = PropsWithChildren<{
    stepNumber: number;
    stepCount: number;
}>;

export const CurrentStepCard = ({ stepNumber, stepCount, children }: CurrentStepCardProps) => (
    <Card noPadding testID="@step-cards/current">
        {stepCount > 1 ? (
            <Box padding="sp16" paddingBottom="sp8">
                <StepCardStepper
                    stepNumber={stepNumber}
                    stepCount={stepCount}
                    color="contentBrand"
                />
            </Box>
        ) : (
            <Box paddingTop="sp16" />
        )}
        {children}
    </Card>
);
