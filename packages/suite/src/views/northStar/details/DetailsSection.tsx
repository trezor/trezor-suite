import { type ReactNode } from 'react';

import { Column, Row, Text } from '@trezor/components';

type DetailsSectionProps = {
    title: ReactNode;
    children: ReactNode;
    /** What stands at the right end of the title line, such as "Add". */
    action?: ReactNode;
    'data-testid'?: string;
};

export const DetailsSection = ({
    title,
    children,
    action,
    'data-testid': dataTest,
}: DetailsSectionProps) => (
    <Column gap={12} alignItems="stretch" data-testid={dataTest}>
        <Row justifyContent="space-between" gap={12} minHeight={32}>
            <Text as="h3" typographyStyle="body-md-strong" margin={{ top: 0, bottom: 0 }}>
                {title}
            </Text>
            {action}
        </Row>
        {children}
    </Column>
);
