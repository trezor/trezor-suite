import { useContext, useEffect, useState } from 'react';
import { KeyboardEvents } from 'react-native-keyboard-controller';

import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';

import { hasFloatingLayout, useBannerAwareSafeAreaInsets } from '@suite-native/atoms';

export const useBottomInsets = () => {
    const [isKeyboardShown, setIsKeyboardShown] = useState(false);
    const { bottom: safeAreaBottom } = useBannerAwareSafeAreaInsets();
    // React Navigation reports zero for side tabs and no height outside the tab navigator.
    const tabBarHeight = useContext(BottomTabBarHeightContext) ?? 0;

    useEffect(() => {
        const subscriptions = [
            KeyboardEvents.addListener('keyboardWillShow', () => setIsKeyboardShown(true)),
            // We need both keyboardWillHide and keyboardDidHide. If the keyboard is closed from
            // a bottom sheet, keyboardWillHide is not trigger on Android. And if we register only
            // keyboardDidHide, the closing animation glitches on both platforms.
            KeyboardEvents.addListener('keyboardWillHide', () => setIsKeyboardShown(false)),
            KeyboardEvents.addListener('keyboardDidHide', () => setIsKeyboardShown(false)),
        ];

        return () => {
            subscriptions.forEach(s => s.remove());
        };
    }, []);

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

export const useIsBottomInsetApplicable = () => useBottomInsets().isBottomInsetApplicable;
