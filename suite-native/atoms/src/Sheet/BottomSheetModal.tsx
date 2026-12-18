import { type ReactNode, type Ref, forwardRef, useCallback, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
    BottomSheetBackdrop,
    type BottomSheetBackdropProps,
    BottomSheetFooter,
    type BottomSheetFooterProps,
    BottomSheetModal as BottomSheetModalBase,
    type BottomSheetModalProps as BottomSheetModalBaseProps,
} from '@gorhom/bottom-sheet';
import { type BottomSheetModalMethods } from '@gorhom/bottom-sheet/lib/typescript/types';

import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';
import { nativeSpacings } from '@trezor/theme';

import { Box, type BoxProps } from '../Box';
import { useScrollDivider } from '../useScrollDivider';
import { BottomSheetHeader, type BottomSheetSubtitleProps } from './BottomSheetHeader';
import { BottomSheetModalContent } from './BottomSheetModalContent';
import { useBottomSheetInteractionGate } from './hooks/useBottomSheetInteractionGate';

export type BottomSheetModalProps = {
    children: ReactNode;
    footer?: ReactNode;
    title?: ReactNode;
    isCloseDisplayed?: boolean;
    bottomSheetCustomProps?: Partial<BottomSheetModalBaseProps>;
    // triggered when the close button is pressed
    onClose?: () => void;
    onBackdropPress?: () => void;
    // triggered Always when the modal is dismissed
    onDismiss?: () => void;
} & BoxProps &
    BottomSheetSubtitleProps;

const backgroundStyle = prepareNativeStyle(({ colors }) => ({
    backgroundColor: colors.surfaceFillPage,
}));

const backdropStyle = prepareNativeStyle(({ colors }) => ({
    backgroundColor: colors.surfaceFillMediaOverlay,
}));

const sheetStyle = prepareNativeStyle<{ left: number; right: number }>((_, { left, right }) => ({
    marginLeft: left,
    marginRight: right,
}));

const footerStyle = prepareNativeStyle<{ bottomInset: number }>(({ colors }, { bottomInset }) => ({
    backgroundColor: colors.surfaceFillPage,
    paddingBottom: bottomInset,
}));

export type BottomSheetModalRef = Ref<BottomSheetModalMethods>;

export const BottomSheetModal = forwardRef<BottomSheetModalMethods, BottomSheetModalProps>(
    (
        {
            children,
            footer,
            title,
            isCloseDisplayed = false,
            subtitle,
            subtitleContent,
            onDismiss,
            bottomSheetCustomProps = {},
            onClose,
            onBackdropPress,
            ...rest
        },
        ref,
    ) => {
        const { top, bottom, left, right } = useSafeAreaInsets();
        const { applyStyle } = useNativeStyles();
        const { scrollDivider, handleScroll } = useScrollDivider();
        const { animatedIndex, isSheetSettled } = useBottomSheetInteractionGate();
        const { height: windowHeight } = useWindowDimensions();

        const [footerHeight, setFooterHeight] = useState(0);

        // This ensures that the bottom sheet content evades the footer if present.
        // Effectively aligns the bottom sheet's top border with screen header buttons.
        const maxDynamicContentSize = windowHeight - top - nativeSpacings.sp8;

        const renderBackdrop = useCallback(
            ({ style, ...props }: BottomSheetBackdropProps) => (
                <BottomSheetBackdrop
                    appearsOnIndex={0}
                    disappearsOnIndex={-1}
                    opacity={1}
                    onPress={onBackdropPress}
                    style={[applyStyle(backdropStyle), style]}
                    {...props}
                />
            ),
            [applyStyle, onBackdropPress],
        );

        const onCloseModal = useCallback(() => {
            onClose?.();
            if (ref && 'current' in ref && ref.current) {
                ref.current.dismiss();
            }
        }, [ref, onClose]);

        return (
            <BottomSheetModalBase
                ref={ref}
                animatedIndex={animatedIndex}
                maxDynamicContentSize={maxDynamicContentSize}
                backgroundStyle={applyStyle(backgroundStyle)}
                backdropComponent={renderBackdrop}
                keyboardBlurBehavior="restore"
                handleComponent={() => (
                    <BottomSheetHeader
                        title={title}
                        {...(subtitleContent === undefined ? { subtitle } : { subtitleContent })}
                        isCloseDisplayed={isCloseDisplayed}
                        onCloseSheet={onCloseModal}
                        scrollDivider={scrollDivider}
                        pointerEvents={isSheetSettled ? 'auto' : 'none'}
                    />
                )}
                footerComponent={({ animatedFooterPosition }: BottomSheetFooterProps) => (
                    <BottomSheetFooter
                        animatedFooterPosition={animatedFooterPosition}
                        style={applyStyle(footerStyle, { bottomInset: footer ? bottom : 0 })}
                    >
                        <Box
                            onLayout={e => setFooterHeight(e.nativeEvent.layout.height)}
                            pointerEvents={isSheetSettled ? 'auto' : 'none'}
                        >
                            {footer}
                        </Box>
                    </BottomSheetFooter>
                )}
                onDismiss={onDismiss}
                {...bottomSheetCustomProps}
                style={[bottomSheetCustomProps.style, applyStyle(sheetStyle, { left, right })]}
            >
                <BottomSheetModalContent
                    handleScroll={handleScroll}
                    bottomInset={bottom + footerHeight}
                    {...rest}
                    pointerEvents={isSheetSettled ? rest.pointerEvents : 'none'}
                >
                    {children}
                </BottomSheetModalContent>
            </BottomSheetModalBase>
        );
    },
);
