import { type ReactNode } from 'react';

import { Row, Text } from '@trezor/components';

type SectionHeadingProps = {
    children: ReactNode;
    count?: number;
    /** What stands at the right end of the line, such as a button. */
    action?: ReactNode;
};

export const SectionHeading = ({ children, count, action }: SectionHeadingProps) => (
    <Row justifyContent="space-between" gap={12} minHeight={36}>
        <Row gap={8} alignItems="baseline">
            <Text as="h2" typographyStyle="body-md-strong" margin={{ top: 0, bottom: 0 }}>
                {children}
            </Text>
            {count !== undefined && (
                <Text typographyStyle="body-md" color="contentTertiary">
                    {count}
                </Text>
            )}
        </Row>
        {action}
    </Row>
);
