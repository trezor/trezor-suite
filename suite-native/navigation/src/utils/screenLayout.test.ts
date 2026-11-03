import { getScreenLayout } from './screenLayout';

const TAB_BAR_HEIGHT = 83;

const params = {
    isScrollable: true,
    hasFooter: false,
    floatingTabBarHeight: TAB_BAR_HEIGHT,
};

describe('getScreenLayout', () => {
    it('keeps the floating tab bar free below the content', () => {
        expect(getScreenLayout(params)).toEqual({ scrollInsets: { bottom: TAB_BAR_HEIGHT } });
    });

    it('leaves the floating tab bar to the footer', () => {
        expect(getScreenLayout({ ...params, hasFooter: true })).toEqual({
            scrollInsets: { bottom: 0 },
        });
    });

    it('leaves the floating tab bar to the list of a screen that is not scrollable', () => {
        expect(getScreenLayout({ ...params, isScrollable: false })).toEqual({
            scrollInsets: { bottom: 0 },
        });
    });
});
