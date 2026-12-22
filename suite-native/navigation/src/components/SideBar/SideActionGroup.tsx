import { type ReactNode, useContext } from 'react';
import { Portal } from 'react-native-teleport';

import { Box, ToolbarIconButtonContext } from '@suite-native/atoms';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { SideActionButton } from './SideActionButton';
import {
    IsInSideActionGroupContext,
    SideActionHostNameContext,
    SideBarLayoutContext,
} from './sideBarContexts';
import {
    SIDE_ACTION_GAP,
    SIDE_ACTION_STEP,
    SIDE_BUTTON_SIZE,
    type SideActionSlot,
} from '../../utils/sideBarLayout';

type SideActionGroupProps = {
    children: ReactNode;
    slot?: SideActionSlot;
    isInlineWhenTight?: boolean;
};

const sideGroupStyle = prepareNativeStyle<{ slot: SideActionSlot }>((_, { slot }) => ({
    width: SIDE_BUTTON_SIZE,
    alignItems: 'center',
    gap: SIDE_ACTION_GAP,
    marginTop: slot * SIDE_ACTION_STEP,
}));

const inlineGroupStyle = prepareNativeStyle(utils => ({
    flexDirection: 'row',
    gap: utils.spacings.sp8,
}));

// Keep the filter sheet mounted when a banner moves the actions back into the header.
export const SideActionGroup = ({
    children,
    slot = 1,
    isInlineWhenTight = false,
}: SideActionGroupProps) => {
    const hostName = useContext(SideActionHostNameContext);
    const layout = useContext(SideBarLayoutContext);
    const { applyStyle } = useNativeStyles();

    if (!layout) return <>{children}</>;

    const isInSideBar = !!hostName && (!isInlineWhenTight || layout.hasRoomForAllActions);

    return (
        <Portal hostName={isInSideBar ? hostName : undefined}>
            <Box
                style={
                    isInSideBar
                        ? applyStyle(sideGroupStyle, { slot })
                        : applyStyle(inlineGroupStyle)
                }
            >
                <IsInSideActionGroupContext.Provider value>
                    <ToolbarIconButtonContext.Provider
                        value={isInSideBar ? SideActionButton : undefined}
                    >
                        {children}
                    </ToolbarIconButtonContext.Provider>
                </IsInSideActionGroupContext.Provider>
            </Box>
        </Portal>
    );
};
