import { type ReactNode } from 'react';

import { Card, Column, Text } from '@trezor/components';

type ReceiveEmptyStateProps = {
    title: ReactNode;
    text: ReactNode;
};

export const ReceiveEmptyState = ({ title, text }: ReceiveEmptyStateProps) => (
    <Card>
        <Column alignItems="center" gap={4} padding={{ vertical: 8 }}>
            <Text typographyStyle="headline-sm" align="center">
                {title}
            </Text>
            <Text typographyStyle="body-sm" intent="neutral" priority="secondary" align="center">
                {text}
            </Text>
        </Column>
    </Card>
);
