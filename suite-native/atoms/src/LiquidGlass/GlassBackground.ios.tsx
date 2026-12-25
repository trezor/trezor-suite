// This is the iOS implementation selected by Metro through the `.ios` filename suffix.
import { StyleSheet } from 'react-native';

import { Host, Spacer } from '@expo/ui/swift-ui';
import { frame, glassEffect } from '@expo/ui/swift-ui/modifiers';

import { isDarkColor, useNativeStyles } from '@trezor/styles-native';
import { hexToRgba } from '@trezor/utils';

import type { GlassBackgroundProps } from './GlassBackground.types';
import { isLiquidGlassAvailable } from './isLiquidGlassAvailable';

/**
 * Capsule of Liquid Glass filling its parent. Renders nothing where Liquid Glass is not available,
 * so the parent has to provide its own background in that case (see `isLiquidGlassAvailable`).
 */
export const GlassBackground = ({ isTinted = false }: GlassBackgroundProps) => {
    const {
        utils: { colors },
    } = useNativeStyles();

    if (!isLiquidGlassAvailable) return null;

    const isDark = isDarkColor(colors.surfaceFillPage);
    // Dark confirmation controls can sit over a light sheet as it moves.
    const tint = isDark && isTinted ? hexToRgba(colors.surfaceFillPage, 0.65) : undefined;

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
                    glassEffect({ glass: { variant: 'regular', tint }, shape: 'capsule' }),
                ]}
            />
        </Host>
    );
};
