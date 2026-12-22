import { nativeSpacings } from '@trezor/theme';

export const SIDE_BUTTON_SIZE = nativeSpacings.sp48;
export const TAB_GAP = 4;
export const TAB_BAR_HEIGHT = 5 * SIDE_BUTTON_SIZE + 6 * TAB_GAP;
export const TAB_BOTTOM_MARGIN = 24;
export const MAX_SIDE_ACTIONS = 3;
export const ACTION_GAP = 12;
export const ACTION_STEP = SIDE_BUTTON_SIZE + ACTION_GAP;

const TAB_SPACE = TAB_BAR_HEIGHT + TAB_BOTTOM_MARGIN;
const MIN_GROUP_GAP = 8;

// The status indicators sit below the camera on the outer display. On the
// inner display in landscape they move up, leaving more room for actions.
export const getSideNavigationLayout = (isLandscape: boolean, availableHeight: number) => {
    const actionTop = isLandscape ? 114 : 166;
    const availableSpace = availableHeight - actionTop - TAB_SPACE - MIN_GROUP_GAP;
    const fits = (count: number) => availableSpace >= count * ACTION_STEP - ACTION_GAP;

    return {
        actionTop,
        hasRoom: availableHeight === 0 || fits(2),
        hasRoomForTools: fits(MAX_SIDE_ACTIONS),
    };
};
