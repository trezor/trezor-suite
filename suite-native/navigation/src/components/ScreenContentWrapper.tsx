import React, { type ReactNode, useRef } from 'react';
import {
    type NativeScrollEvent,
    type NativeSyntheticEvent,
    type ScrollViewProps,
} from 'react-native';
import {
    KeyboardAwareScrollView,
    type KeyboardAwareScrollViewRef,
} from 'react-native-keyboard-controller';

import { useBannerAwareSafeAreaInsets, useScrollDivider } from '@suite-native/atoms';
import { ScrollViewContext } from '@suite-native/scrollview';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { useDynamicHeader } from './DynamicHeader/DynamicScreenHeaderContext';

type ScreenContentProps = {
    children: ReactNode;
    isScrollable: boolean;
    hasHeader: boolean;
    // Space covered by a floating header, which the content and the scroll indicator keep free.
    topInset: number;
    scrollIndicatorBottomInset: number;
    focusedInputBottomOffset?: number;
    isDynamicHeader?: boolean;
    refreshControl?: ScrollViewProps['refreshControl'];
};

const screenContentWrapperStyle = prepareNativeStyle<{ paddingTop: number }>(
    (_, { paddingTop }) => ({ flexGrow: 1, paddingTop }),
);

export const ScreenContentWrapper = ({
    children,
    isScrollable,
    hasHeader,
    topInset,
    scrollIndicatorBottomInset,
    focusedInputBottomOffset,
    refreshControl,
    isDynamicHeader = false,
}: ScreenContentProps) => {
    const scrollViewRef = useRef<KeyboardAwareScrollViewRef | null>(null);
    const { applyStyle } = useNativeStyles();
    const { left, right } = useBannerAwareSafeAreaInsets();

    const { scrollDivider, handleScroll } = useScrollDivider({ left, right });
    const { handleDynamicHeaderScroll } = useDynamicHeader();

    const scrollHandler = (() => {
        if (hasHeader && isDynamicHeader) {
            return (event: NativeSyntheticEvent<NativeScrollEvent>) => {
                handleDynamicHeaderScroll(event);
                handleScroll(event);
            };
        }
        if (hasHeader) {
            return handleScroll;
        }

        return undefined;
    })();

    return isScrollable ? (
        <>
            {scrollDivider}
            <KeyboardAwareScrollView
                ref={scrollViewRef}
                bottomOffset={focusedInputBottomOffset}
                refreshControl={refreshControl}
                keyboardShouldPersistTaps="handled"
                contentInsetAdjustmentBehavior="never"
                automaticallyAdjustsScrollIndicatorInsets={false}
                scrollIndicatorInsets={{
                    left,
                    right,
                    top: topInset,
                    bottom: scrollIndicatorBottomInset,
                }}
                contentContainerStyle={applyStyle(screenContentWrapperStyle, {
                    paddingTop: topInset,
                })}
                onScroll={scrollHandler}
                testID="@screen/mainScrollView"
            >
                <ScrollViewContext.Provider value={scrollViewRef}>
                    {children}
                </ScrollViewContext.Provider>
            </KeyboardAwareScrollView>
        </>
    ) : (
        <>{children}</>
    );
};
