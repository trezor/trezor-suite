import styled from 'styled-components';

import { isDesktop, isMacOs } from '@trezor/env-utils';

import { GlobalSearch } from '../../search/GlobalSearch';
import { NorthStarTopBarContainer } from '../NorthStarLayoutStructure';
import { MACOS_WINDOW_BUTTONS_WIDTH } from '../northStarLayoutConstants';
import { HideBalancesButton } from './HideBalancesButton';
import { HistoryButtons } from './HistoryButtons';
import { RefreshButton } from './RefreshButton';
import { SidebarToggleButton } from './SidebarToggleButton';

// The search field stays in the middle of the window whatever stands on either side of it.
const Side = styled.div<{ $align: 'start' | 'end' }>`
    display: flex;
    flex: 1 1 0;
    align-items: center;
    justify-content: ${({ $align }) => ($align === 'start' ? 'flex-start' : 'flex-end')};
    gap: 4px;
    min-width: 0;
`;

const WindowButtonsSpace = styled.div`
    flex: 0 0 ${MACOS_WINDOW_BUTTONS_WIDTH}px;
`;

export const TopBar = () => (
    <NorthStarTopBarContainer data-testid="@north-star/top-bar">
        <Side $align="start">
            {isDesktop() && isMacOs() && <WindowButtonsSpace />}
            <SidebarToggleButton />
            <HistoryButtons />
        </Side>
        <GlobalSearch />
        <Side $align="end">
            <RefreshButton />
            <HideBalancesButton />
        </Side>
    </NorthStarTopBarContainer>
);
