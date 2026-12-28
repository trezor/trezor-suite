import styled from 'styled-components';

import { PANEL_GAP, PANEL_RADIUS, TOP_BAR_HEIGHT } from './northStarLayoutConstants';

export const NorthStarApp = styled.div`
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
    height: 100dvh;
    overflow: hidden;
    background: ${({ theme }) => theme.surfaceFillSunken};
`;

export const NorthStarBody = styled.div`
    display: flex;
    flex: 1;
    min-height: 0;
    gap: ${PANEL_GAP}px;
    padding: 0 ${PANEL_GAP}px ${PANEL_GAP}px 0;
`;

// Banners keep their place above the page; the panel below is the only thing that scrolls.
export const NorthStarMain = styled.div`
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
    min-height: 0;
    gap: ${PANEL_GAP}px;
`;

export const NorthStarPanel = styled.div`
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    border-radius: ${PANEL_RADIUS}px;
    border: 1px solid ${({ theme }) => theme.surfaceBorderSunken};
    background: ${({ theme }) => theme.surfaceFillPage};
`;

export const NorthStarTopBarContainer = styled.header`
    display: flex;
    flex: 0 0 ${TOP_BAR_HEIGHT}px;
    align-items: center;
    gap: 8px;
    padding: 0 ${PANEL_GAP}px;
`;
