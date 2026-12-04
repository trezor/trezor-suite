import { Fragment, type ReactNode } from 'react';

import { Card, Divider, Row, Text } from '@trezor/components';

export type EarnPositionInfoCardRow = {
    key: string;
    label: ReactNode;
    value: ReactNode;
    isHidden?: boolean;
    onClick?: () => void;
};

type EarnPositionInfoCardProps = {
    rows: EarnPositionInfoCardRow[];
};

export const EarnPositionInfoCard = ({ rows }: EarnPositionInfoCardProps) => {
    const visibleRows = rows.filter(row => !row.isHidden);

    return (
        <Card paddingType="none">
            {visibleRows.map((row, index) => (
                <Fragment key={row.key}>
                    <Row
                        alignItems="center"
                        justifyContent="space-between"
                        padding={{ horizontal: 20, vertical: 12 }}
                        height={56}
                        onClick={row.onClick}
                        cursor={row.onClick ? 'pointer' : 'default'}
                        data-testid={`@earn/position/info-row/${row.key}`}
                    >
                        <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                            {row.label}
                        </Text>

                        <Text
                            typographyStyle="body-sm"
                            data-testid={`@earn/position/info-row/${row.key}/value`}
                        >
                            {row.value}
                        </Text>
                    </Row>

                    {index < visibleRows.length - 1 && <Divider margin={{ vertical: 0 }} />}
                </Fragment>
            ))}
        </Card>
    );
};
