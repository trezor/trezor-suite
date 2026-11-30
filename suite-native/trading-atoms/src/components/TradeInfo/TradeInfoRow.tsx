import { Pressable } from 'react-native';

import { HStack, type StackProps } from '@suite-native/atoms';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

const infoRowStyle = prepareNativeStyle<{
    isCompact?: boolean;
    noBorder?: boolean;
    noHorizontalPadding?: boolean;
    noVerticalPadding?: boolean;
}>(
    (
        { spacings, colors, borders },
        { isCompact, noBorder, noHorizontalPadding, noVerticalPadding },
    ) => ({
        paddingHorizontal: noHorizontalPadding ? 0 : spacings.sp16,
        paddingVertical: noVerticalPadding ? 0 : spacings.sp12,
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
                    }),
                    style,
                ]}
            >
                {children}
            </HStack>
        </Pressable>
    );
};
