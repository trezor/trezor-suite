import { Platform, useWindowDimensions } from 'react-native';

import { DISCREET_PLACEHOLDER } from '@suite-common/discreet-mode';
import { Discreet, Text, type TextProps, getAccessibilityFontScale } from '@suite-native/atoms';
import { useNativeStyles } from '@trezor/styles-native';

import { EmptyAmountText } from './EmptyAmountText';

type DiscreetNumberPlaceholderProps = Pick<TextProps, 'variant' | 'color'>;

// Inline views end at the text baseline. TT Satoshi's ascender is 915 of its 1000 units per em.
const SATOSHI_ASCENT_RATIO = 0.915;

export const DiscreetNumberPlaceholder = ({
    variant = 'body-md',
    color = 'contentPrimary',
}: DiscreetNumberPlaceholderProps) => {
    const { utils } = useNativeStyles();
    const { fontScale, scale } = useWindowDimensions();
    const fontSize =
        utils.typography[variant].fontSize * getAccessibilityFontScale(variant, fontScale);

    const ascent = Math.floor(fontSize * SATOSHI_ASCENT_RATIO * scale) / scale;
    const blurRadius = fontSize / 5;

    return (
        <>
            {/* Keep the parent's line height when the first character is a native view on iOS. */}
            {Platform.OS === 'ios' && <EmptyAmountText variant={variant} />}
            <Discreet style={{ height: ascent }} justifyContent="center" blurIntensity={blurRadius}>
                <Text variant={variant} color={color} style={{ paddingHorizontal: blurRadius }}>
                    {DISCREET_PLACEHOLDER}
                </Text>
            </Discreet>
        </>
    );
};
