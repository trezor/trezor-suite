import { type ReactNode } from 'react';

import styled, { css } from 'styled-components';

import { selectSelectedAccountKey } from '@suite/account';
import {
    injectSuiteRouterHistory,
    isAccountTabRoute,
    resolveEffectiveBackgroundRouteName,
    selectRoute,
} from '@suite/router';
import { selectAccounts } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { Row } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { zIndices } from '@trezor/theme';

import { HEADER_HEIGHT } from '#src/constants/suite/layout';
import { useSelector } from '#src/hooks/suite/useSelector';

import { AssetDetailActions } from './AssetDetailActions';
import { DashboardSendReceive } from './GlobalSendReceive/DashboardSendReceive';
import { HeaderActions } from './HeaderActions';
import { HeaderDropdown } from './HeaderDropdown';
import { PageName } from './PageNames/PageName';
import { TradeActions } from './TradeActions';

const Container = styled.div<{ $expandable?: boolean }>`
    position: sticky;
    top: 0;
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    gap: 8px;
    min-height: ${HEADER_HEIGHT};
    padding: 8px 16px;
    background: ${({ theme }) => theme.surfaceFillPage};
    border-bottom: 1px solid ${({ theme }) => theme.borderNeutral};
    z-index: ${zIndices.pageHeader};

    ${({ $expandable }) =>
        !$expandable &&
        css`
            height: ${HEADER_HEIGHT};
            overflow: hidden;
        `}
`;

const PageHeaderIndex = () => {
    const hasAccounts = useSelector(state => selectAccounts(state).length > 0);

    if (!hasAccounts) return null;

    return (
        <Row gap={12}>
            <HeaderDropdown />
            <TradeActions source={{ from: 'dashboard/header' }} />
            <DashboardSendReceive />
        </Row>
    );
};

interface PageHeaderProps {
    children?: ReactNode;
    expandable?: boolean;
    walletAccountKey?: AccountKey;
}

export const PageHeader = ({ children, expandable, walletAccountKey }: PageHeaderProps) => {
    const selectedAccountKey = useSelector(selectSelectedAccountKey);
    const route = useSelector(selectRoute);
    const { suiteRouterHistory } = useServices(injectSuiteRouterHistory);
    const effectiveRouteName = resolveEffectiveBackgroundRouteName(
        route,
        suiteRouterHistory.getLocation(),
    );
    // During lazy navigation the outgoing header still renders. Its dialogs would disappear
    // when the wallet header replaces it.
    const showAccountActions =
        walletAccountKey &&
        walletAccountKey === selectedAccountKey &&
        isAccountTabRoute(effectiveRouteName);

    // handle moment when children are not rendered yet in the Trade section
    const isTradeSection = !!effectiveRouteName?.includes('wallet-trading');

    if (isTradeSection || children != null) {
        return <Container $expandable={expandable}>{children}</Container>;
    }

    return (
        <Container>
            <PageName />

            {effectiveRouteName === 'suite-index' && <PageHeaderIndex />}
            {effectiveRouteName === 'suite-asset' && <AssetDetailActions />}
            {showAccountActions && <HeaderActions />}
        </Container>
    );
};
