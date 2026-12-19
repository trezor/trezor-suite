import { type ReactNode } from 'react';

import { Box, H3, Paragraph, StepList } from '@trezor/components';

type DetailProgressProps = {
    title: ReactNode;
    description: ReactNode;
    children: ReactNode;
};

export const DetailProgress = ({ title, description, children }: DetailProgressProps) => (
    <Box padding={20}>
        <H3 data-testid="@trading/transaction/detail/header">{title}</H3>
        <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
            {description}
        </Paragraph>
        <Box margin={{ top: 32, bottom: 12 }}>
            <StepList bulletSize="medium" bulletGap={12} gap={24} titleGap={12}>
                {children}
            </StepList>
        </Box>
    </Box>
);
