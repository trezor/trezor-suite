import { useEffect } from 'react';
import { Appearance } from 'react-native';

import { type AppColorScheme, useUserColorScheme } from './useUserColorScheme';

const nativeColorSchemes = {
    system: 'unspecified',
    standard: 'light',
    dark: 'dark',
} as const satisfies Record<AppColorScheme, Appearance.ColorSchemeOverride>;

export const useSyncNativeColorScheme = () => {
    const { userColorScheme } = useUserColorScheme();

    useEffect(() => {
        Appearance.setColorScheme(nativeColorSchemes[userColorScheme]);
    }, [userColorScheme]);
};
