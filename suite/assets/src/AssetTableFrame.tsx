import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { Card, Table } from '@trezor/components';

type AssetTableFrameProps = {
    assetHeader: ReactNode;
    banner?: ReactNode;
    children: ReactNode;
    'data-testid': string;
};

export const AssetTableFrame = ({
    assetHeader,
    banner,
    children,
    'data-testid': dataTestId,
}: AssetTableFrameProps) => (
    <Card paddingType="none" data-testid={dataTestId}>
        {banner}
        <Table
            isRowHighlightedOnHover
            colWidths={[{ minWidth: '200px' }, { width: '25%' }, { width: '25%' }]}
        >
            <Table.Header>
                <Table.Row>
                    <Table.Cell>{assetHeader}</Table.Cell>
                    <Table.Cell align="end">
                        <Translation id="TR_EXCHANGE_RATE" />
                    </Table.Cell>
                    <Table.Cell align="end">
                        <Translation id="TR_BALANCE" />
                    </Table.Cell>
                </Table.Row>
            </Table.Header>
            <Table.Body>{children}</Table.Body>
        </Table>
    </Card>
);
