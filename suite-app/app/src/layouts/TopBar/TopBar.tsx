import styled from 'styled-components';

import { Row } from '@trezor/components';
import { isDesktop, isMacOs } from '@trezor/env-utils';

import { DiscreetModeButton } from './DiscreetModeButton';
import { GlobalSearch } from './GlobalSearch/GlobalSearch';
import { HistoryNavigationButtons } from './HistoryNavigationButtons';
import { RefreshButton } from './RefreshButton';
import { SidebarToggleButton } from './SidebarToggleButton';

// On macOS the desktop app has no window bar, and the close, minimize and zoom buttons sit over
// the top left corner of the page.
const TRAFFIC_LIGHTS_WIDTH = 80;

const Container = styled.header<{ $hasTrafficLights: boolean }>`
    display: grid;
    grid-template-columns: 1fr minmax(0, 440px) 1fr;
    flex: none;
    align-items: center;
    gap: 16px;
    height: 48px;
    padding: 0 12px 0
        ${({ $hasTrafficLights }) => ($hasTrafficLights ? TRAFFIC_LIGHTS_WIDTH : 12)}px;
    border-bottom: 1px solid ${({ theme }) => theme.surfaceBorderSunken};
    background: ${({ theme }) => theme.surfaceFillSunken};
`;

export const TopBar = () => (
    <Container $hasTrafficLights={isDesktop() && isMacOs()} data-testid="@top-bar">
        <Row gap={4} justifyContent="flex-start">
            <SidebarToggleButton />
            <HistoryNavigationButtons />
        </Row>
        <GlobalSearch />
        <Row gap={4} justifyContent="flex-end">
            <RefreshButton />
            <DiscreetModeButton />
        </Row>
    </Container>
);
