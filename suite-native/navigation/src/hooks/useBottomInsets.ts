import { useContext, useEffect, useState } from 'react';
import { KeyboardEvents } from 'react-native-keyboard-controller';

import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';

import { hasFloatingLayout, useBannerAwareSafeAreaInsets } from '@suite-native/atoms';

import { getBottomInsets } from '../utils/bottomInsets';

export const useBottomInsets = () => {
    const [isKeyboardShown, setIsKeyboardShown] = useState(false);
    const { bottom: safeAreaBottom } = useBannerAwareSafeAreaInsets();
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

    return getBottomInsets({ hasFloatingLayout, tabBarHeight, isKeyboardShown, safeAreaBottom });
};

export const useIsBottomInsetApplicable = () => useBottomInsets().isBottomInsetApplicable;
