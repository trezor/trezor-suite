import { type ReactNode } from 'react';

import { Table } from '@trezor/components';

type AssetTableRowLayoutProps = {
    identity: ReactNode;
    price?: ReactNode;
    balance?: ReactNode;
    onOpen: () => void;
    hasBorderTop?: boolean;
    assetNameTestId?: string;
    'data-testid': string;
};

export const AssetTableRowLayout = ({
    identity,
    price,
    balance,
    onOpen,
    hasBorderTop,
    assetNameTestId,
    'data-testid': testId,
}: AssetTableRowLayoutProps) => (
    <Table.Row hasBorderTop={hasBorderTop} onClick={onOpen} data-testid={testId}>
        <Table.Cell data-testid={assetNameTestId}>{identity}</Table.Cell>
        <Table.Cell align="end">{price}</Table.Cell>
        <Table.Cell align="end">{balance}</Table.Cell>
    </Table.Row>
);
