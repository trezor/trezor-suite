import { type ReactNode } from 'react';

import styled from 'styled-components';

import { Card, Column } from '@trezor/components';
import { belowBreakpoint, breakpoints } from '@trezor/theme';

const Wrapper = styled.div`
    gap: 16px;
    display: grid;
    grid-template-columns: minmax(0, 1fr) 420px;

    @media ${belowBreakpoint(breakpoints.desktop)} {
        display: flex;
        flex-direction: column;
    }
`;

type DetailLayoutProps = {
    status: ReactNode;
    sidebar: ReactNode;
    children?: ReactNode;
};

export const DetailLayout = ({ status, sidebar, children }: DetailLayoutProps) => (
    <Wrapper data-testid="@trading/transaction/detail">
        <Column gap={20}>
            <Card paddingType="none" data-testid="@trading/transaction/detail/status-card">
                {status}
            </Card>
            {children}
        </Column>
        {sidebar}
    </Wrapper>
);
