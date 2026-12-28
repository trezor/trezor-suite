import { type ReactNode } from 'react';

import { Row, Text } from '@trezor/components';

type DetailsRowProps = {
    label: ReactNode;
    children: ReactNode;
    'data-testid'?: string;
};

/** A label on the left and its value on the right. Long values wrap instead of being cut. */
export const DetailsRow = ({ label, children, 'data-testid': dataTest }: DetailsRowProps) => (
    <Row justifyContent="space-between" alignItems="flex-start" gap={16} data-testid={dataTest}>
        <Text typographyStyle="body-sm" color="contentSecondary" textWrap="nowrap">
            {label}
        </Text>
        <Text typographyStyle="body-sm" align="end" overflowWrap="anywhere" as="div">
            {children}
        </Text>
    </Row>
);
