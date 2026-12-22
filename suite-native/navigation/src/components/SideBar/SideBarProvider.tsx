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
import { canShowSideTabs, getSideTabCount } from '../../routeUtils';
import { getSideBarLayout } from '../../utils/sideBarLayout';

type SideBarProviderProps = {
    children: ReactNode;
    state: NavigationState<RootStackParamList>;
    edge: SideBarEdge | undefined;
    actionTop: number | undefined;
};

export const SideBarProvider = ({ children, state, edge, actionTop }: SideBarProviderProps) => {
    const { height } = useWindowDimensions();
    // Global banners can reduce the navigator height without resizing the window.
    const [measuredHeight, setMeasuredHeight] = useState<number>();
    const tabCount = getSideTabCount(state.routes);
    const layout = edge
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
