import { type ReactNode } from 'react';

import { Column } from '@trezor/components';

import { DayHeader } from './DayHeader';

type TransactionsGroupProps = {
    dateKey: string;
    children?: ReactNode;
    index: number;
    isPending: boolean;
};

export const TransactionsGroup = ({
    dateKey,
    isPending,
    children,
    index,
}: TransactionsGroupProps) => (
    <Column
        gap={10}
        data-testid={`@wallet/accounts/transaction-list/${isPending ? 'pending' : 'confirmed'}/group/${index}`}
    >
        <DayHeader dateKey={dateKey} />
        <Column gap={16}>{children}</Column>
    </Column>
);
