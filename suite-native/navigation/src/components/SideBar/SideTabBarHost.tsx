import { PortalHost } from 'react-native-teleport';

import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { type SideBarEdge } from './sideBarContexts';
import {
    SIDE_BAR_MARGIN,
    SIDE_BAR_WIDTH,
    SIDE_TAB_BAR_BOTTOM_MARGIN,
} from '../../utils/sideBarLayout';

// The tabs belong to AppTabs, while each screen owns its header actions during stack transitions.
export const SIDE_TAB_BAR_HOST_NAME = 'side-tab-bar';

type SideTabBarHostProps = {
    edge: SideBarEdge;
    height: number;
};

// Anchor the host itself so the bar follows the display edge while AppTabs is behind a detail.
const tabBarHostStyle = prepareNativeStyle<SideTabBarHostProps>((_, { edge, height }) => ({
    position: 'absolute',
    [edge]: SIDE_BAR_MARGIN,
    bottom: SIDE_TAB_BAR_BOTTOM_MARGIN,
    width: SIDE_BAR_WIDTH,
    height,
    pointerEvents: 'box-none',
}));

export const SideTabBarHost = ({ edge, height }: SideTabBarHostProps) => {
    const { applyStyle } = useNativeStyles();

    return (
        <PortalHost
            name={SIDE_TAB_BAR_HOST_NAME}
            style={applyStyle(tabBarHostStyle, { edge, height })}
        />
    );
};
