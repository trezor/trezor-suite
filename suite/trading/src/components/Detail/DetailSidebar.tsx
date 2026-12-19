import { type ReactNode } from 'react';

import { Card, Column } from '@trezor/components';

type DetailSidebarProps = {
    children: ReactNode;
};

export const DetailSidebar = ({ children }: DetailSidebarProps) => (
    <Card paddingType="none" data-testid="@trading/transaction/detail/sidebar">
        <Column gap={24} padding={{ vertical: 24 }}>
            {children}
        </Column>
    </Card>
);
