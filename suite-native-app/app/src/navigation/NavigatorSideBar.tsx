import { type ReactNode, useState } from 'react';
import { type NativeSyntheticEvent, StyleSheet, type ViewProps } from 'react-native';

import { type NavigationState } from '@react-navigation/native';
import { requireNativeView, requireOptionalNativeModule } from 'expo';
import { useVerticalBarEdgeIOS } from 'expo-status-bar';

import {
    type RootStackParamList,
    SIDE_BAR_WIDTH,
    type SideBarEdge,
    SideBarProvider,
} from '@suite-native/navigation';

type SideBarLayoutViewProps = ViewProps & {
    edge: SideBarEdge;
    barWidth: number;
    onBarPositionChange: (event: NativeSyntheticEvent<{ top: number }>) => void;
};

type NavigatorSideBarProps = {
    children: ReactNode;
    state: NavigationState<RootStackParamList>;
};

const SideBarLayoutView = requireOptionalNativeModule('SideBarLayout')
    ? requireNativeView<SideBarLayoutViewProps>('SideBarLayout')
    : null;

const SIDE_BAR_EDGES = { leading: 'left', trailing: 'right' } as const;

export const NavigatorSideBar = ({ children, state }: NavigatorSideBarProps) => {
    const verticalBarEdge = useVerticalBarEdgeIOS();
    const [actionTop, setActionTop] = useState<number>();
    const edge = verticalBarEdge ? SIDE_BAR_EDGES[verticalBarEdge] : undefined;

    return (
        <SideBarProvider state={state} edge={edge} actionTop={actionTop}>
            {edge && SideBarLayoutView && (
                <SideBarLayoutView
                    edge={edge}
                    barWidth={SIDE_BAR_WIDTH}
                    pointerEvents="none"
                    style={StyleSheet.absoluteFill}
                    onBarPositionChange={({ nativeEvent }) => setActionTop(nativeEvent.top)}
                />
            )}
            {children}
        </SideBarProvider>
    );
};
