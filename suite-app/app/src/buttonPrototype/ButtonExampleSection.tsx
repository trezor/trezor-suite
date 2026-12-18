import { type ReactNode } from 'react';

import { Column, H4, Paragraph, Row } from '@trezor/components';

type ButtonExampleSectionProps = {
    title: string;
    description?: string;
    children: ReactNode;
};

export const ButtonExampleSection = ({
    title,
    description,
    children,
}: ButtonExampleSectionProps) => (
    <Column gap={8} alignItems="stretch">
        <Column gap={2}>
            <H4>{title}</H4>
            {description && (
                <Paragraph intent="neutral" priority="secondary" typographyStyle="body-sm">
                    {description}
                </Paragraph>
            )}
        </Column>
        <Row gap={8} flexWrap="wrap" alignItems="center">
            {children}
        </Row>
    </Column>
);
