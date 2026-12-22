import { type ReactNode, useContext } from 'react';
import { useKeyboardState } from 'react-native-keyboard-controller';
import { Portal } from 'react-native-teleport';

import { SIDE_TAB_BAR_HOST_NAME } from './SideTabBarHost';
import { IsSideTabBarVisibleContext } from './sideBarContexts';

type SideTabBarPortalProps = {
    children: ReactNode;
};

export const SideTabBarPortal = ({ children }: SideTabBarPortalProps) => {
    const isKeyboardVisible = useKeyboardState(state => state.isVisible);
    const isSideTabBarVisible = useContext(IsSideTabBarVisibleContext);

    // An unmounted or hidden host puts its portal children back at the source.
    if (!isSideTabBarVisible || isKeyboardVisible) return null;

    return <Portal hostName={SIDE_TAB_BAR_HOST_NAME}>{children}</Portal>;
};
