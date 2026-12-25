import { Fragment, type ReactNode } from 'react';

import { Card, Divider, GhostContainer, Row, Text } from '@trezor/components';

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

type EarnPositionInfoCardRowContentProps = {
    row: EarnPositionInfoCardRow;
};

const EarnPositionInfoCardRowContent = ({ row }: EarnPositionInfoCardRowContentProps) => (
    <Row
        alignItems="center"
        justifyContent="space-between"
        padding={{ horizontal: 20, vertical: 12 }}
        height={56}
        data-testid={`@earn/position/info-row/${row.key}`}
    >
        <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
            {row.label}
        </Text>

        <Text
            typographyStyle="body-sm"
            intent="neutral"
            data-testid={`@earn/position/info-row/${row.key}/value`}
        >
            {row.value}
        </Text>
    </Row>
);

export const EarnPositionInfoCard = ({ rows }: EarnPositionInfoCardProps) => {
    const visibleRows = rows.filter(row => !row.isHidden);

    return (
        <Card paddingType="none">
            {visibleRows.map((row, index) => (
                <Fragment key={row.key}>
                    {row.onClick ? (
                        <GhostContainer
                            onClick={row.onClick}
                            width="100%"
                            borderRadius={0}
                            data-testid={`@earn/position/info-row/${row.key}/button`}
                        >
                            <EarnPositionInfoCardRowContent row={row} />
                        </GhostContainer>
                    ) : (
                        <EarnPositionInfoCardRowContent row={row} />
                    )}

                    {index < visibleRows.length - 1 && <Divider margin={{ vertical: 0 }} />}
                </Fragment>
            ))}
        </Card>
    );
};
