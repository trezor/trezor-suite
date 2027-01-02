type GetBottomInsetsParams = {
    hasFloatingLayout: boolean;
    // React Navigation reports zero for side tabs and no height outside the tab navigator.
    tabBarHeight: number;
    isKeyboardShown: boolean;
    safeAreaBottom: number;
};

export const getBottomInsets = ({
    hasFloatingLayout,
    tabBarHeight,
    isKeyboardShown,
    safeAreaBottom,
}: GetBottomInsetsParams) => {
    const isBottomInsetApplicable = !tabBarHeight && !isKeyboardShown;
    const hasFloatingTabBar = hasFloatingLayout && tabBarHeight > 0;
    const floatingTabBarHeight = hasFloatingTabBar && !isKeyboardShown ? tabBarHeight : 0;

    return {
        isBottomInsetApplicable,
        hasFloatingTabBar,
        floatingTabBarHeight,
        // Space that a list reaching the bottom of the screen keeps free below its last item.
        bottomInset: isBottomInsetApplicable ? safeAreaBottom : floatingTabBarHeight,
    };
};
