type GetScreenLayoutParams = {
    hasFloatingLayout: boolean;
    isScrollable: boolean;
    safeAreaTop: number;
    hasHeader: boolean;
    isHeaderFloating: boolean;
    isHeaderDynamic: boolean;
    // Undefined until the header is measured.
    headerHeight?: number;
    hasFooter: boolean;
    isFooterFloating: boolean;
    footerHeight: number;
    floatingTabBarHeight: number;
};

const NO_INSETS = { top: 0, bottom: 0 };

export const getScreenLayout = ({
    hasFloatingLayout,
    isScrollable,
    safeAreaTop,
    hasHeader,
    isHeaderFloating,
    isHeaderDynamic,
    headerHeight,
    hasFooter,
    isFooterFloating,
    footerHeight,
    floatingTabBarHeight,
}: GetScreenLayoutParams) => {
    const shouldFloatHeader =
        hasFloatingLayout && isHeaderFloating && hasHeader && !isHeaderDynamic;
    // The header stays in the normal flow until its measured height can replace it as padding.
    const isHeaderOutOfFlow = shouldFloatHeader && headerHeight !== undefined;
    const headerInset = isHeaderOutOfFlow ? safeAreaTop + headerHeight : 0;

    const shouldFloatFooter = hasFloatingLayout && isFooterFloating && hasFooter;
    const floatingFooterHeight = shouldFloatFooter ? footerHeight : 0;
    // The footer keeps the floating tab bar free on its own.
    const tabBarInset = hasFooter ? 0 : floatingTabBarHeight;

    return {
        shouldFloatHeader,
        isHeaderOutOfFlow,
        shouldFloatFooter,
        containerTopInset: isHeaderOutOfFlow ? 0 : safeAreaTop,
        topEdgeFade: isHeaderOutOfFlow
            ? { solidHeight: safeAreaTop, fadeHeight: headerHeight }
            : undefined,
        // Kept free by the scroll view of the screen.
        scrollInsets: isScrollable
            ? { top: headerInset, bottom: tabBarInset + floatingFooterHeight }
            : NO_INSETS,
        // Kept free by the list of a screen that is not scrollable.
        floatingInsets: isScrollable
            ? NO_INSETS
            : { top: headerInset, bottom: floatingFooterHeight },
    };
};
