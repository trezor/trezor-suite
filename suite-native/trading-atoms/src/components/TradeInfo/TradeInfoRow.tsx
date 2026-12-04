import { Pressable } from 'react-native';

import { HStack, type StackProps } from '@suite-native/atoms';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';
import { type NativeSpacing } from '@trezor/theme';

const infoRowStyle = prepareNativeStyle<{
    isCompact?: boolean;
    noBorder?: boolean;
    noHorizontalPadding?: boolean;
    noVerticalPadding?: boolean;
    verticalPadding: NativeSpacing;
}>(
    (
        { spacings, colors, borders },
        { isCompact, noBorder, noHorizontalPadding, noVerticalPadding, verticalPadding },
    ) => ({
        paddingHorizontal: noHorizontalPadding ? 0 : spacings.sp16,
        paddingVertical: noVerticalPadding ? 0 : spacings[verticalPadding],
        borderTopColor: colors.borderNeutral,
        borderTopWidth: noBorder ? 0 : borders.widths.small,
        justifyContent: 'space-between',
        alignItems: 'center',
        minHeight: spacings.sp52,
        extend: {
            condition: !!isCompact,
            style: {
                borderTopWidth: 0,
                paddingBottom: 0,
                minHeight: 0,
            },
        },
    }),
);

type TradeInfoRowProps = StackProps & {
    isCompact?: boolean;
    noBorder?: boolean;
    onPress?: () => void;
    noHorizontalPadding?: boolean;
    noVerticalPadding?: boolean;
    verticalPadding?: NativeSpacing;
};

export const TradeInfoRow = ({
    children,
    isCompact,
    noBorder,
    onPress,
    testID,
    style,
    noHorizontalPadding,
    noVerticalPadding,
    verticalPadding = 'sp12',
    ...rest
}: TradeInfoRowProps) => {
    const { applyStyle } = useNativeStyles();

    return (
        <Pressable onPress={onPress} testID={testID}>
            <HStack
                {...rest}
                style={[
                    applyStyle(infoRowStyle, {
                        isCompact,
                        noBorder,
                        noHorizontalPadding,
                        noVerticalPadding,
                        verticalPadding,
                    }),
                    style,
                ]}
            >
                {children}
            </HStack>
        </Pressable>
    );
};
