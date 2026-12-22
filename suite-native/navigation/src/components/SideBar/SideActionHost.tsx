import { useContext } from 'react';
import { PortalHost } from 'react-native-teleport';

import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import {
    SideActionHostNameContext,
    type SideBarEdge,
    SideBarLayoutContext,
    useSideBarEdge,
} from './sideBarContexts';
import {
    SIDE_ACTIONS_HEIGHT,
    SIDE_BAR_MARGIN,
    SIDE_BUTTON_SIZE,
    SIDE_TAB_GAP,
} from '../../utils/sideBarLayout';

const actionHostStyle = prepareNativeStyle<{ edge: SideBarEdge; top: number }>(
    (_, { edge, top }) => ({
        position: 'absolute',
        zIndex: 1,
        [edge]: SIDE_BAR_MARGIN + SIDE_TAB_GAP,
        top,
        width: SIDE_BUTTON_SIZE,
        height: SIDE_ACTIONS_HEIGHT,
        pointerEvents: 'box-none',
    }),
);

export const SideActionHost = () => {
    const { applyStyle } = useNativeStyles();
    const edge = useSideBarEdge();
    const hostName = useContext(SideActionHostNameContext);
    const layout = useContext(SideBarLayoutContext);

    if (!hostName || !edge || !layout) return null;

    return (
        <PortalHost
            name={hostName}
            style={applyStyle(actionHostStyle, { edge, top: layout.actionTop })}
        />
    );
};
