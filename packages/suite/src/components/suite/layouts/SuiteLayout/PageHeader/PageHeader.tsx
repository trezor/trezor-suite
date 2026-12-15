import { type ReactNode } from 'react';

import styled, { css } from 'styled-components';

import { selectSelectedAccountKey } from '@suite/account';
import {
    injectSuiteRouterHistory,
    isAccountTabRoute,
    resolveEffectiveBackgroundRouteName,
    selectRoute,
} from '@suite/router';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { selectAccounts } from '@suite-common/wallet-core';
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

type PageHeaderIndexProps = {
    deviceKey: DeviceKey | undefined;
};

const PageHeaderIndex = ({ deviceKey }: PageHeaderIndexProps) => {
    const hasAccounts = useSelector(state => selectAccounts(state).length > 0);

    if (!hasAccounts) return null;

    return (
        <Row gap={12}>
            <HeaderDropdown />
            <TradeActions source={{ from: 'dashboard/header' }} />
            <DashboardSendReceive deviceKey={deviceKey} />
        </Row>
    );
};

interface PageHeaderProps {
    children?: ReactNode;
    expandable?: boolean;
}

export const PageHeader = ({ children, expandable }: PageHeaderProps) => {
    const selectedAccountKey = useSelector(selectSelectedAccountKey);
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const route = useSelector(selectRoute);
    const { suiteRouterHistory } = useServices(injectSuiteRouterHistory);
    const effectiveRouteName = resolveEffectiveBackgroundRouteName(
        route,
        suiteRouterHistory.getLocation(),
    );
    const isAccountTabPage = isAccountTabRoute(effectiveRouteName);

    // handle moment when children are not rendered yet in the Trade section
    const isTradeSection = !!effectiveRouteName?.includes('wallet-trading');

    if (isTradeSection || children != null) {
        return <Container $expandable={expandable}>{children}</Container>;
    }

    return (
        <Container>
            <PageName deviceKey={selectedDeviceKey} />

            {effectiveRouteName === 'suite-index' && (
                <PageHeaderIndex deviceKey={selectedDeviceKey} />
            )}
            {effectiveRouteName === 'suite-asset' && (
                <AssetDetailActions deviceKey={selectedDeviceKey} />
            )}
            {!!selectedAccountKey && isAccountTabPage && (
                <HeaderActions deviceKey={selectedDeviceKey} />
            )}
        </Container>
    );
};
