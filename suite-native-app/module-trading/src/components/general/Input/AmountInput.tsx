import {
    type Ref,
    useCallback,
    useImperativeHandle,
    useLayoutEffect,
    useRef,
    useState,
} from 'react';
import {
    type Insets,
    type LayoutChangeEvent,
    Pressable,
    TextInput,
    type TextInputInstance,
    type TextInputProps,
    View,
} from 'react-native';
import { useSelector } from 'react-redux';

import { Box, BoxSkeleton, HStack, TEXT_MAX_FONT_MULTIPLIER, Text } from '@suite-native/atoms';
import { selectLocale } from '@suite-native/intl';
import { useLocalizedAmountInput } from '@suite-native/localized-amount-input';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';
import { type NativeTypographyStyle, typographyStylesBase } from '@trezor/theme';
import { clamp } from '@trezor/utils';

type AmountInputSizeConfig = {
    typography: NativeTypographyStyle;
    maxFontSize: number;
    minFontSize: number;
    lineHeightRatio: number;
    minWidth: number;
    shrinkThreshold: number;
    growHysteresis: number;
};

const amountInputSizes = {
    medium: {
        typography: 'body-md',
        maxFontSize: 34,
        minFontSize: 17,
        lineHeightRatio: 1.235,
        minWidth: 70,
        shrinkThreshold: 20,
        growHysteresis: 20,
    },
    small: {
        typography: 'body-sm',
        maxFontSize: typographyStylesBase['body-sm'].fontSize,
        minFontSize: 10,
        lineHeightRatio:
            typographyStylesBase['body-sm'].lineHeight / typographyStylesBase['body-sm'].fontSize,
        minWidth: 40,
        shrinkThreshold: 20,
        growHysteresis: 20,
    },
} as const satisfies Record<string, AmountInputSizeConfig>;

export type AmountInputSize = keyof typeof amountInputSizes;

export type AmountInputProps = {
    maxDecimals?: number;
    maxLength?: number;
    hasError?: boolean;
    onChangeText: (text: string | undefined) => void;
    isLoading?: boolean;
    loadingAccessibilityLabel?: string;
    size?: AmountInputSize;
    prefix?: string;
    hitSlop?: Insets | number;
    ref?: Ref<TextInputInstance>;
} & Omit<
    TextInputProps,
    | 'style'
    | 'onLayout'
    | 'onContentSizeChange'
    | 'onChangeText'
    | 'hitSlop'
    | 'maxLength'
    | 'selection'
>;

export const AMOUNT_INPUT_TEST_ID = '@trading/amountInput/wrapper';
export const AMOUNT_INPUT_CONTENT_TEST_ID = '@trading/amountInput/content';

const REMEASURE_MIN_WIDTH_OFFSET = 0.01;

const getLineHeight = (fontSize: number, sizeConfig: AmountInputSizeConfig) =>
    Math.floor(fontSize * sizeConfig.lineHeightRatio);

const boxStyle = prepareNativeStyle(() => ({
    flex: 1,
    alignItems: 'flex-start',
    paddingLeft: 0,
    marginLeft: 0,
    overflow: 'visible',
}));

const contentStyle = prepareNativeStyle<{ lineHeight: number }>((_, { lineHeight }) => ({
    minHeight: lineHeight,
}));

const skeletonWrapperStyle = prepareNativeStyle<{ height: number }>((_, { height }) => ({
    height,
    justifyContent: 'center',
}));

type TextStyleParams = {
    sizeConfig: AmountInputSizeConfig;
    fontSize: number;
    hasError: boolean;
    isPlaceholder: boolean;
};

const textStyle = prepareNativeStyle<TextStyleParams>(
    ({ colors, typography }, { sizeConfig, fontSize, hasError, isPlaceholder }) => ({
        ...typography[sizeConfig.typography],
        color: colors.contentPrimary,
        fontSize,
        lineHeight: undefined,

        extend: [
            { condition: isPlaceholder, style: { color: colors.contentSecondary } },
            { condition: hasError, style: { color: colors.contentCritical } },
        ],
    }),
);

type InputStyleParams = {
    sizeConfig: AmountInputSizeConfig;
    isRemeasureToggled: boolean;
};

const inputStyle = prepareNativeStyle<InputStyleParams>(
    (_, { sizeConfig, isRemeasureToggled }) => ({
        minWidth: sizeConfig.minWidth + (isRemeasureToggled ? REMEASURE_MIN_WIDTH_OFFSET : 0),
        padding: 0,
        textAlignVertical: 'center',
    }),
);

const placeholderContainerStyle = prepareNativeStyle(() => ({
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    justifyContent: 'center',
}));

const useInputLayoutControls = (value: string | undefined, sizeConfig: AmountInputSizeConfig) => {
    const { maxFontSize, minFontSize, minWidth, shrinkThreshold, growHysteresis } = sizeConfig;

    const [availableWidth, setAvailableWidth] = useState(minWidth + shrinkThreshold);
    const [measuredFontSize, setFontSize] = useState(maxFontSize);
    const [contentHeight, setContentHeight] = useState<number>();
    const [isRemeasureToggled, setIsRemeasureToggled] = useState(false);

    // When JS replaces the typed text with the formatted one, Fabric measures the TextInput from its previous
    // text and stores the formatted text only after that layout pass, so the content layout lags one value
    // behind. Changing the TextInput props makes it measure the formatted text before the frame is drawn.
    useLayoutEffect(() => {
        setIsRemeasureToggled(isToggled => !isToggled);
    }, [value]);

    const fontSize = clamp(measuredFontSize, minFontSize, maxFontSize);

    const handleAvailableWith = useCallback(({ nativeEvent }: LayoutChangeEvent) => {
        const { width } = nativeEvent.layout;
        setAvailableWidth(width);
    }, []);

    const handleFontSizeOnContentChange = useCallback(
        ({ nativeEvent }: LayoutChangeEvent) => {
            const { width: contentWidth, height } = nativeEvent.layout;
            setContentHeight(height);

            if (contentWidth === 0 || availableWidth === 0 || !value) {
                setFontSize(maxFontSize);

                return;
            }

            const shrinkThresholdWidth = availableWidth - shrinkThreshold;
            if (contentWidth > shrinkThresholdWidth) {
                const newFontSize = Math.max(
                    Math.floor((shrinkThresholdWidth / contentWidth) * fontSize),
                    minFontSize,
                );
                setFontSize(newFontSize);
            }

            const growThresholdWidth = shrinkThresholdWidth - growHysteresis;
            if (contentWidth < growThresholdWidth) {
                const newFontSize = Math.min(
                    Math.floor((shrinkThresholdWidth / contentWidth) * fontSize),
                    maxFontSize,
                );
                setFontSize(newFontSize);
            }
        },
        [
            availableWidth,
            fontSize,
            value,
            maxFontSize,
            minFontSize,
            shrinkThreshold,
            growHysteresis,
        ],
    );

    return {
        fontSize,
        contentHeight,
        isRemeasureToggled,
        onBoxLayout: handleAvailableWith,
        onContentLayout: handleFontSizeOnContentChange,
    };
};

type AmountInputPlaceholderProps = {
    placeholder: string;
    sizeConfig: AmountInputSizeConfig;
    fontSize: number;
    hasError: boolean;
};

const AmountInputPlaceholder = ({
    placeholder,
    sizeConfig,
    fontSize,
    hasError,
}: AmountInputPlaceholderProps) => {
    const { applyStyle } = useNativeStyles();

    return (
        <Box
            style={applyStyle(placeholderContainerStyle)}
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
        >
            <Text
                variant={sizeConfig.typography}
                style={applyStyle(textStyle, {
                    sizeConfig,
                    fontSize,
                    hasError,
                    isPlaceholder: true,
                })}
                maxFontSizeMultiplier={TEXT_MAX_FONT_MULTIPLIER}
                numberOfLines={1}
            >
                {placeholder}
            </Text>
        </Box>
    );
};

export const AmountInput = ({
    onPress,
    value,
    maxDecimals,
    maxLength,
    onChangeText,
    hasError = false,
    onFocus,
    onBlur,
    isLoading,
    loadingAccessibilityLabel,
    size = 'medium',
    prefix,
    hitSlop,
    placeholder = '0.0',
    ref,
    onSelectionChange,
    ...inputProps
}: AmountInputProps) => {
    const innerRef = useRef<TextInputInstance>(null);
    const locale = useSelector(selectLocale);

    useImperativeHandle(ref, () => innerRef.current!, []);

    const sizeConfig = amountInputSizes[size];
    const { applyStyle } = useNativeStyles();

    const localizedAmountInputProps = useLocalizedAmountInput({
        rawAmount: value,
        locale,
        maxDecimals,
        maxLength,
        onRawAmountChange: onChangeText,
        onSelectionChange,
    });
    const { fontSize, contentHeight, isRemeasureToggled, onBoxLayout, onContentLayout } =
        useInputLayoutControls(localizedAmountInputProps.value, sizeConfig);

    const focusInputCallback = useCallback(() => {
        innerRef.current?.focus();
    }, [innerRef]);
    const wrapperOnPress = onPress ?? focusInputCallback;

    if (isLoading) {
        const skeletonHeight = getLineHeight(sizeConfig.maxFontSize, sizeConfig);

        return (
            <View
                style={applyStyle(skeletonWrapperStyle, {
                    height: Math.max(contentHeight ?? 0, skeletonHeight),
                })}
            >
                <BoxSkeleton
                    height={skeletonHeight}
                    width={sizeConfig.minWidth}
                    accessibilityLabel={loadingAccessibilityLabel}
                />
            </View>
        );
    }

    const textStyleParams: TextStyleParams = {
        sizeConfig,
        fontSize,
        hasError,
        isPlaceholder: !value,
    };

    // Note: it would be nice to use `onContentSizeChange` instead of `onLayout` on `<Pressable />` once this bug is fixed https://github.com/facebook/react-native/issues/29702.
    // It would also allow us to remove `innerRef` and `useImperativeHandle` logic.
    return (
        <Pressable
            hitSlop={hitSlop}
            style={applyStyle(boxStyle)}
            onLayout={onBoxLayout}
            testID={AMOUNT_INPUT_TEST_ID}
            onPress={wrapperOnPress}
        >
            <HStack
                spacing="sp2"
                alignItems="center"
                style={applyStyle(contentStyle, {
                    lineHeight: getLineHeight(fontSize, sizeConfig),
                })}
                onLayout={onContentLayout}
                testID={AMOUNT_INPUT_CONTENT_TEST_ID}
            >
                {!!prefix && (
                    <Text
                        variant={sizeConfig.typography}
                        style={applyStyle(textStyle, textStyleParams)}
                        maxFontSizeMultiplier={TEXT_MAX_FONT_MULTIPLIER}
                        accessibilityElementsHidden
                        importantForAccessibility="no-hide-descendants"
                    >
                        {prefix}
                    </Text>
                )}
                <Box>
                    {!value && (
                        <AmountInputPlaceholder
                            placeholder={placeholder}
                            sizeConfig={sizeConfig}
                            fontSize={fontSize}
                            hasError={hasError}
                        />
                    )}
                    <TextInput
                        ref={innerRef}
                        style={[
                            applyStyle(textStyle, textStyleParams),
                            applyStyle(inputStyle, { sizeConfig, isRemeasureToggled }),
                        ]}
                        maxFontSizeMultiplier={TEXT_MAX_FONT_MULTIPLIER}
                        keyboardType="decimal-pad"
                        inputMode="decimal"
                        placeholder={placeholder}
                        placeholderTextColor="transparent"
                        {...localizedAmountInputProps}
                        onFocus={onFocus}
                        onBlur={onBlur}
                        onPress={onPress}
                        {...inputProps}
                    />
                </Box>
            </HStack>
        </Pressable>
    );
};
