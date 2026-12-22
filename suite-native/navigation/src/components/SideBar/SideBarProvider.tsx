import { type ReactNode, useState } from 'react';
import { useWindowDimensions } from 'react-native';

import { type NavigationState } from '@react-navigation/native';

import { Box } from '@suite-native/atoms';

import { SideTabBarHost } from './SideTabBarHost';
import {
    IsSideTabBarVisibleContext,
    type SideBarEdge,
    SideBarEdgeContext,
    SideBarLayoutContext,
} from './sideBarContexts';
import { type RootStackParamList } from '../../navigators';
import { canShowSideTabs } from '../../routeUtils';
import { getSideBarLayout } from '../../utils/sideBarLayout';

type SideBarProviderProps = {
    children: ReactNode;
    state: NavigationState<RootStackParamList>;
    edge: SideBarEdge | undefined;
    actionTop: number | undefined;
    tabCount: number;
};

export const SideBarProvider = ({
    children,
    state,
    edge,
    actionTop,
    tabCount,
}: SideBarProviderProps) => {
    const { height } = useWindowDimensions();
    // Global banners can reduce the navigator height without resizing the window.
    const [measuredHeight, setMeasuredHeight] = useState<number>();
    // iOS briefly clears the edge when folding. Keep measured headers and portals mounted.
    const layout =
        edge || actionTop !== undefined
            ? getSideBarLayout({ actionTop, availableHeight: measuredHeight ?? height, tabCount })
            : undefined;
    const activeEdge = layout?.hasRoom ? edge : undefined;

    return (
        <Box flex={1} onLayout={event => setMeasuredHeight(event.nativeEvent.layout.height)}>
            <SideBarEdgeContext.Provider value={activeEdge}>
                <IsSideTabBarVisibleContext.Provider
                    value={!!activeEdge && canShowSideTabs(state.routes)}
                >
                    <SideBarLayoutContext.Provider value={layout}>
                        {children}
                    </SideBarLayoutContext.Provider>
                </IsSideTabBarVisibleContext.Provider>
                {activeEdge && layout && (
                    <SideTabBarHost edge={activeEdge} height={layout.tabBarHeight} />
                )}
            </SideBarEdgeContext.Provider>
        </Box>
    );
};
