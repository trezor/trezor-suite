import { type ReactNode } from 'react';

import { Column, IconCircle, Row, Text } from '@trezor/components';
import { InfoIcon } from '@trezor/icons';

type StakingPositionDetailMinimumBalanceRowProps = {
    title: ReactNode;
    description: ReactNode | null;
    'data-testid'?: string;
};

export const StakingPositionDetailMinimumBalanceRow = ({
    title,
    description,
    'data-testid': dataTestId,
}: StakingPositionDetailMinimumBalanceRowProps) => (
    <Row
        padding={{ horizontal: 20, vertical: 12 }}
        gap={12}
        alignItems="center"
        data-testid={dataTestId}
    >
        <IconCircle icon={InfoIcon} intent="info" size={24} />

        <Column>
            <Text typographyStyle="body-sm-strong">{title}</Text>

            {description !== null && (
                <Text typographyStyle="body-xs" intent="neutral" priority="secondary">
                    {description}
                </Text>
            )}
        </Column>
    </Row>
);
