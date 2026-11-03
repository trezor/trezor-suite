import { getBottomInsets } from './bottomInsets';

const SAFE_AREA_BOTTOM = 34;
const TAB_BAR_HEIGHT = 83;

const params = {
    hasFloatingLayout: false,
    tabBarHeight: 0,
    isKeyboardShown: false,
    safeAreaBottom: SAFE_AREA_BOTTOM,
};

describe('getBottomInsets', () => {
    describe.each([false, true])('with floating layout %s', hasFloatingLayout => {
        it('keeps the safe area free outside of the tab navigator and beside side tabs', () => {
            expect(getBottomInsets({ ...params, hasFloatingLayout })).toEqual({
                isBottomInsetApplicable: true,
                hasFloatingTabBar: false,
                floatingTabBarHeight: 0,
                bottomInset: SAFE_AREA_BOTTOM,
            });
        });

        it('keeps nothing free above the keyboard', () => {
            expect(
                getBottomInsets({ ...params, hasFloatingLayout, isKeyboardShown: true }),
            ).toEqual({
                isBottomInsetApplicable: false,
                hasFloatingTabBar: false,
                floatingTabBarHeight: 0,
                bottomInset: 0,
            });
        });
    });

    it('keeps nothing free above a tab bar that takes layout space', () => {
        expect(getBottomInsets({ ...params, tabBarHeight: TAB_BAR_HEIGHT })).toEqual({
            isBottomInsetApplicable: false,
            hasFloatingTabBar: false,
            floatingTabBarHeight: 0,
            bottomInset: 0,
        });
    });

    it('keeps the height of a floating tab bar free', () => {
        expect(
            getBottomInsets({ ...params, hasFloatingLayout: true, tabBarHeight: TAB_BAR_HEIGHT }),
        ).toEqual({
            isBottomInsetApplicable: false,
            hasFloatingTabBar: true,
            floatingTabBarHeight: TAB_BAR_HEIGHT,
            bottomInset: TAB_BAR_HEIGHT,
        });
    });

    it('keeps nothing free while the keyboard covers a floating tab bar', () => {
        expect(
            getBottomInsets({
                ...params,
                hasFloatingLayout: true,
                tabBarHeight: TAB_BAR_HEIGHT,
                isKeyboardShown: true,
            }),
        ).toEqual({
            isBottomInsetApplicable: false,
            hasFloatingTabBar: true,
            floatingTabBarHeight: 0,
            bottomInset: 0,
        });
    });
});
