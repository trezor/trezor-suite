import { type ReactNode } from 'react';

import { useActiveColorScheme, useSyncNativeColorScheme } from '@suite-native/theme';
import { StylesProvider as StylesStyleProvider, createRenderer } from '@trezor/styles-native';
import { prepareNativeTheme } from '@trezor/theme';

type StylesProviderProps = {
    children: ReactNode;
};

const renderer = createRenderer();

export const StylesProvider = ({ children }: StylesProviderProps) => {
    const colorVariant = useActiveColorScheme();
    useSyncNativeColorScheme();
    const theme = prepareNativeTheme({ colorVariant });

    return (
        <StylesStyleProvider theme={theme} renderer={renderer}>
            {children}
        </StylesStyleProvider>
    );
};
