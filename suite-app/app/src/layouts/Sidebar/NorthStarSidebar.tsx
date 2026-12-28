import { useSelector } from 'react-redux';

import styled from 'styled-components';

import { selectIsAnyDeviceSelected } from '@suite-common/device';
import {
    DeviceSelector,
    NORTH_STAR_SIDEBAR_SLIM_WIDTH,
    NORTH_STAR_SIDEBAR_WIDTH,
    QuickActions,
    ResponsiveContext,
    useIsNorthStarSidebarSlim,
    useResponsiveContext,
} from '@trezor/suite';

import { BottomNavigation } from './BottomNavigation';
import { Navigation } from './Navigation';

const Container = styled.nav<{ $width: number }>`
    display: flex;
    flex: 0 0 ${({ $width }) => $width}px;
    flex-direction: column;
    width: ${({ $width }) => $width}px;
    min-height: 0;
    overflow: hidden auto;
`;

const Spacer = styled.div`
    flex: 1;
`;

/**
 * The sidebar of the North Star layout: navigation only. Accounts live on Home, and hiding
 * balances moved to the top bar. Settings and the device card stay at the bottom.
 */
export const NorthStarSidebar = () => {
    const isSlim = useIsNorthStarSidebarSlim();
    const responsiveContext = useResponsiveContext();
    const isAnyDeviceSelected = useSelector(selectIsAnyDeviceSelected);
    const width = isSlim ? NORTH_STAR_SIDEBAR_SLIM_WIDTH : NORTH_STAR_SIDEBAR_WIDTH;

    return (
        // The shared navigation items read the context to know whether to show their names.
        <ResponsiveContext.Provider
            value={{ ...responsiveContext, isSidebarCollapsed: isSlim, sidebarWidth: width }}
        >
            <Container $width={width} data-testid="@north-star/sidebar">
                <Navigation />
                <Spacer />
                <BottomNavigation />
                <QuickActions isSidebarCollapsed={isSlim} isHideBalancesShown={false} />
                {isAnyDeviceSelected && <DeviceSelector />}
            </Container>
        </ResponsiveContext.Provider>
    );
};
