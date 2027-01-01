import { type ReactNode } from 'react';

import { Card, Column, Grid, useMediaQuery } from '@trezor/components';
import { belowBreakpoint, breakpoints } from '@trezor/theme';

type DetailLayoutProps = {
    status: ReactNode;
    sidebar: ReactNode;
    children?: ReactNode;
};

export const DetailLayout = ({ status, sidebar, children }: DetailLayoutProps) => {
    const isBelowDesktop = useMediaQuery(belowBreakpoint(breakpoints.desktop));

    return (
        <Grid
            data-testid="@trading/transaction/detail"
            columns={isBelowDesktop ? 'minmax(0, 1fr)' : 'minmax(0, 1fr) 420px'}
            gap={16}
        >
            <Column gap={20}>
                <Card paddingType="none" data-testid="@trading/transaction/detail/status-card">
                    {status}
                </Card>
                {children}
            </Column>
            {sidebar}
        </Grid>
    );
};
