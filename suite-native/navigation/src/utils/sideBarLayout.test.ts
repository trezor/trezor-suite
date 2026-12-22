import {
    MAX_SIDE_ACTIONS,
    MIN_SIDE_ACTIONS,
    SIDE_ACTIONS_HEIGHT,
    SIDE_ACTION_GAP,
    SIDE_ACTION_STEP,
    SIDE_GROUPS_GAP,
    SIDE_TAB_BAR_BOTTOM_MARGIN,
    getSideBarLayout,
} from './sideBarLayout';

const MAX_SIDE_TABS = 5;
const availableHeight = 700;

const getActionTopWithRoomFor = (actionCount: number, tabCount = MAX_SIDE_TABS) => {
    const { tabBarHeight } = getSideBarLayout({ actionTop: 0, availableHeight, tabCount });

    return (
        availableHeight -
        SIDE_TAB_BAR_BOTTOM_MARGIN -
        tabBarHeight -
        SIDE_GROUPS_GAP -
        (actionCount * SIDE_ACTION_STEP - SIDE_ACTION_GAP)
    );
};

describe('getSideBarLayout', () => {
    it('keeps all actions just above the tabs until the bar position is known', () => {
        const layout = getSideBarLayout({
            actionTop: undefined,
            availableHeight,
            tabCount: MAX_SIDE_TABS,
        });
        const firstTabTop = availableHeight - SIDE_TAB_BAR_BOTTOM_MARGIN - layout.tabBarHeight;

        expect(layout.hasRoomForAllActions).toBe(true);
        expect(firstTabTop - (layout.actionTop + SIDE_ACTIONS_HEIGHT)).toBe(SIDE_GROUPS_GAP);
    });

    it('reports room for all actions only while they stay clear of the tabs', () => {
        const actionTop = getActionTopWithRoomFor(MAX_SIDE_ACTIONS);

        expect(
            getSideBarLayout({ actionTop, availableHeight, tabCount: MAX_SIDE_TABS }),
        ).toMatchObject({ hasRoom: true, hasRoomForAllActions: true });
        expect(
            getSideBarLayout({
                actionTop: actionTop + 1,
                availableHeight,
                tabCount: MAX_SIDE_TABS,
            }),
        ).toMatchObject({ hasRoom: true, hasRoomForAllActions: false });
    });

    it('has no room once the minimum number of actions would reach the tabs', () => {
        const actionTop = getActionTopWithRoomFor(MIN_SIDE_ACTIONS);

        expect(
            getSideBarLayout({ actionTop, availableHeight, tabCount: MAX_SIDE_TABS }).hasRoom,
        ).toBe(true);
        expect(
            getSideBarLayout({ actionTop: actionTop + 1, availableHeight, tabCount: MAX_SIDE_TABS })
                .hasRoom,
        ).toBe(false);
    });

    it('leaves more room for actions when fewer tabs are shown', () => {
        const actionTop = getActionTopWithRoomFor(MAX_SIDE_ACTIONS, MAX_SIDE_TABS - 1);

        expect(
            getSideBarLayout({ actionTop, availableHeight, tabCount: MAX_SIDE_TABS })
                .hasRoomForAllActions,
        ).toBe(false);
        expect(
            getSideBarLayout({ actionTop, availableHeight, tabCount: MAX_SIDE_TABS - 1 })
                .hasRoomForAllActions,
        ).toBe(true);
    });
});
