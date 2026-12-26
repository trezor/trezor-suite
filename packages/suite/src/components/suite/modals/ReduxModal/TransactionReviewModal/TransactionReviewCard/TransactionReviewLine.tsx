import { type ReactNode } from 'react';

import { Column, InfoItem, Text } from '@trezor/components';

type TransactionReviewLineProps = {
    /** Names the line for tests. */
    id: string;
    label?: ReactNode;
    children: ReactNode;
};

/** A value on a review card, next to its label when it has one. */
export const TransactionReviewLine = ({ id, label, children }: TransactionReviewLineProps) => (
    <Column data-testid={`@modal/output-${id}`}>
        <Text typographyStyle="body-sm" as="div">
            {label ? (
                <InfoItem
                    label={
                        <Text intent="neutral" data-testid="@modal/output-headline">
                            {label}
                        </Text>
                    }
                    direction="row"
                    verticalAlignment="start"
                >
                    <Text as="div" align="end" data-testid="@modal/output-value">
                        {children}
                    </Text>
                </InfoItem>
            ) : (
                <Text data-testid="@modal/output-value">{children}</Text>
            )}
        </Text>
    </Column>
);
