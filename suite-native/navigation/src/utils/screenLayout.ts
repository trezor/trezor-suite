type GetScreenLayoutParams = {
    isScrollable: boolean;
    hasFooter: boolean;
    floatingTabBarHeight: number;
};

export const getScreenLayout = ({
    isScrollable,
    hasFooter,
    floatingTabBarHeight,
}: GetScreenLayoutParams) => {
    // The footer keeps the floating tab bar free on its own.
    const tabBarInset = hasFooter ? 0 : floatingTabBarHeight;

    return {
        // Kept free by the scroll view of the screen.
        scrollInsets: { bottom: isScrollable ? tabBarInset : 0 },
    };
};
