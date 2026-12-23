import { getScreenLayout } from './screenLayout';

const SAFE_AREA_TOP = 59;
const HEADER_HEIGHT = 72;
const FOOTER_HEIGHT = 64;
const TAB_BAR_HEIGHT = 83;

const params = {
    hasFloatingLayout: true,
    isScrollable: true,
    safeAreaTop: SAFE_AREA_TOP,
    hasHeader: false,
    isHeaderFloating: false,
    isHeaderDynamic: false,
    headerHeight: undefined,
    hasFooter: false,
    isFooterFloating: false,
    footerHeight: 0,
    floatingTabBarHeight: 0,
};

const floatingHeader = { hasHeader: true, isHeaderFloating: true };
const floatingFooter = {
    hasFooter: true,
    isFooterFloating: true,
    footerHeight: FOOTER_HEIGHT,
    floatingTabBarHeight: TAB_BAR_HEIGHT,
};

const inFlowLayout = {
    shouldFloatHeader: false,
    isHeaderOutOfFlow: false,
    shouldFloatFooter: false,
    containerTopInset: SAFE_AREA_TOP,
    topEdgeFade: undefined,
    scrollInsets: { top: 0, bottom: 0 },
    floatingInsets: { top: 0, bottom: 0 },
};

describe('getScreenLayout', () => {
    it('keeps the header and the footer in the flow without the floating layout', () => {
        expect(
            getScreenLayout({
                ...params,
                ...floatingHeader,
                ...floatingFooter,
                hasFloatingLayout: false,
                headerHeight: HEADER_HEIGHT,
                floatingTabBarHeight: 0,
            }),
        ).toEqual(inFlowLayout);
    });

    it('keeps the header in the flow until it is measured', () => {
        expect(getScreenLayout({ ...params, ...floatingHeader })).toEqual({
            ...inFlowLayout,
            shouldFloatHeader: true,
        });
    });

    it('scrolls the content under a measured floating header', () => {
        expect(
            getScreenLayout({ ...params, ...floatingHeader, headerHeight: HEADER_HEIGHT }),
        ).toEqual({
            ...inFlowLayout,
            shouldFloatHeader: true,
            isHeaderOutOfFlow: true,
            containerTopInset: 0,
            topEdgeFade: { solidHeight: SAFE_AREA_TOP, fadeHeight: HEADER_HEIGHT },
            scrollInsets: { top: SAFE_AREA_TOP + HEADER_HEIGHT, bottom: 0 },
        });
    });

    it('moves only the content when a floating header collapses', () => {
        expect(getScreenLayout({ ...params, ...floatingHeader, headerHeight: 0 })).toEqual({
            ...inFlowLayout,
            shouldFloatHeader: true,
            isHeaderOutOfFlow: true,
            containerTopInset: 0,
            topEdgeFade: { solidHeight: SAFE_AREA_TOP, fadeHeight: 0 },
            scrollInsets: { top: SAFE_AREA_TOP, bottom: 0 },
        });
    });

    it('does not float a dynamic header', () => {
        expect(
            getScreenLayout({
                ...params,
                ...floatingHeader,
                isHeaderDynamic: true,
                headerHeight: HEADER_HEIGHT,
            }),
        ).toEqual(inFlowLayout);
    });

    it('keeps the floating tab bar free below the content', () => {
        expect(getScreenLayout({ ...params, floatingTabBarHeight: TAB_BAR_HEIGHT })).toEqual({
            ...inFlowLayout,
            scrollInsets: { top: 0, bottom: TAB_BAR_HEIGHT },
        });
    });

    it('leaves the floating tab bar to a footer that takes layout space', () => {
        expect(getScreenLayout({ ...params, ...floatingFooter, isFooterFloating: false })).toEqual(
            inFlowLayout,
        );
    });

    it('keeps a floating footer free below the content', () => {
        expect(getScreenLayout({ ...params, ...floatingFooter })).toEqual({
            ...inFlowLayout,
            shouldFloatFooter: true,
            scrollInsets: { top: 0, bottom: FOOTER_HEIGHT },
        });
    });

    it('hands the insets over to the list of a screen that is not scrollable', () => {
        expect(
            getScreenLayout({
                ...params,
                ...floatingHeader,
                ...floatingFooter,
                isScrollable: false,
                headerHeight: HEADER_HEIGHT,
            }),
        ).toEqual({
            shouldFloatHeader: true,
            isHeaderOutOfFlow: true,
            shouldFloatFooter: true,
            containerTopInset: 0,
            topEdgeFade: { solidHeight: SAFE_AREA_TOP, fadeHeight: HEADER_HEIGHT },
            scrollInsets: { top: 0, bottom: 0 },
            floatingInsets: { top: SAFE_AREA_TOP + HEADER_HEIGHT, bottom: FOOTER_HEIGHT },
        });
    });
});
