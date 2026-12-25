import { nativeSpacings } from '@trezor/theme';

export const SIDE_BUTTON_SIZE = nativeSpacings.sp48;
export const SIDE_TAB_GAP = nativeSpacings.sp4;
export const SIDE_BAR_WIDTH = SIDE_BUTTON_SIZE + 2 * SIDE_TAB_GAP;
export const SIDE_BAR_MARGIN = nativeSpacings.sp20;
export const SIDE_TAB_BAR_BOTTOM_MARGIN = nativeSpacings.sp24;
export const MAX_SIDE_TABS = 5;
export const MIN_SIDE_ACTIONS = 2;
export const MAX_SIDE_ACTIONS = 3;
export const SIDE_ACTION_GAP = nativeSpacings.sp12;
export const SIDE_ACTION_STEP = SIDE_BUTTON_SIZE + SIDE_ACTION_GAP;
export const SIDE_ACTIONS_HEIGHT = MAX_SIDE_ACTIONS * SIDE_ACTION_STEP - SIDE_ACTION_GAP;
export const SIDE_GROUPS_GAP = nativeSpacings.sp8;

export type SideActionSlot = 0 | 1 | 2;

export type SideBarLayout = {
    actionTop: number;
    tabBarHeight: number;
    hasRoom: boolean;
    hasRoomForAllActions: boolean;
};

type GetSideBarLayoutParams = {
    actionTop: number | undefined;
    availableHeight: number;
    tabCount: number;
};

export const getSideBarLayout = ({
    actionTop,
    availableHeight,
    tabCount,
}: GetSideBarLayoutParams): SideBarLayout => {
    const tabBarHeight = tabCount * SIDE_BUTTON_SIZE + (tabCount + 1) * SIDE_TAB_GAP;
    const actionBottomLimit =
        availableHeight - SIDE_TAB_BAR_BOTTOM_MARGIN - tabBarHeight - SIDE_GROUPS_GAP;
    // Until UIKit reports a bar position, keep the full action group just above the tabs.
    const top = actionTop ?? Math.max(0, actionBottomLimit - SIDE_ACTIONS_HEIGHT);
    const hasRoomFor = (actionCount: number) =>
        actionBottomLimit - top >= actionCount * SIDE_ACTION_STEP - SIDE_ACTION_GAP;

    return {
        actionTop: top,
        tabBarHeight,
        hasRoom: hasRoomFor(MIN_SIDE_ACTIONS),
        hasRoomForAllActions: hasRoomFor(MAX_SIDE_ACTIONS),
    };
};
