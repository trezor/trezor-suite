import { useContext, useEffect, useState } from 'react';
import { KeyboardEvents } from 'react-native-keyboard-controller';

import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';

import { isLiquidGlassAvailable } from '@suite-native/atoms';

export const useBottomInsets = () => {
    const [isKeyboardShown, setIsKeyboardShown] = useState(false);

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

    const tabBarHeight = useContext(BottomTabBarHeightContext) ?? 0;

    const hasFloatingTabs = isLiquidGlassAvailable && tabBarHeight > 0;

    // React Navigation reports zero for side tabs and no height outside the tab navigator.
    return {
        isBottomInsetApplicable: !tabBarHeight && !isKeyboardShown,
        hasFloatingTabs,
        floatingTabBarHeight: hasFloatingTabs && !isKeyboardShown ? tabBarHeight : 0,
    };
};

export const useIsBottomInsetApplicable = () => useBottomInsets().isBottomInsetApplicable;
