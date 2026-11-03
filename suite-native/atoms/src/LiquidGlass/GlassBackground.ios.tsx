// This is the iOS implementation selected by Metro through the `.ios` filename suffix.
import { StyleSheet } from 'react-native';

import { Host, Spacer } from '@expo/ui/swift-ui';
import { frame, glassEffect } from '@expo/ui/swift-ui/modifiers';

import { isDarkColor, useNativeStyles } from '@trezor/styles-native';

import { isLiquidGlassAvailable } from './isLiquidGlassAvailable';

/**
 * Capsule of Liquid Glass filling its parent. Renders nothing where Liquid Glass is not available,
 * so the parent has to provide its own background in that case (see `isLiquidGlassAvailable`).
 */
export const GlassBackground = () => {
    const {
        utils: { colors },
    } = useNativeStyles();

    if (!isLiquidGlassAvailable) return null;

    const isDark = isDarkColor(colors.surfaceFillPage);

    return (
        <Host
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
            // Glass placed near screen edges would otherwise be shrunk by SwiftUI to avoid the safe area.
            ignoreSafeArea="all"
            // Glass follows the app theme rather than the system appearance, which may differ.
            colorScheme={isDark ? 'dark' : 'light'}
        >
            <Spacer
                modifiers={[
                    frame({ maxWidth: Infinity, maxHeight: Infinity }),
                    glassEffect({ glass: { variant: 'regular' }, shape: 'capsule' }),
                ]}
            />
        </Host>
    );
};
