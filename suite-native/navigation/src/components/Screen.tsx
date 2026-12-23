import { type ReactNode, useMemo, useState } from 'react';
import { type ScrollViewProps, View, type ViewProps } from 'react-native';
import { SystemBars } from 'react-native-edge-to-edge';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import { LinearTransition } from 'react-native-reanimated';
import { type EdgeInsets } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';

import { useRoute } from '@react-navigation/native';
import { type RequireOneOrNone } from 'type-fest';

import { selectIsAnyBannerMessageActive } from '@suite-common/message-system';
import {
    AnimatedView,
    Box,
    ScreenTopEdgeFade,
    hasFloatingLayout,
    useBannerAwareSafeAreaInsets,
} from '@suite-native/atoms';
import { KeyboardToolbar, KeyboardToolbarHost } from '@suite-native/keyboard';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';
import { type Color, type NativeSpacing } from '@trezor/theme';

import { useAndroidNavigationBarStyle } from '../hooks/useAndroidNavigationBarStyle';
import { useBottomInsets } from '../hooks/useBottomInsets';
import { getScreenLayout } from '../utils/screenLayout';
import { type DynamicScreenHeaderProps } from './DynamicHeader/DynamicScreenHeader';
import { DynamicHeaderProvider } from './DynamicHeader/DynamicScreenHeaderContext';
import { DynamicScrollableScreenContentHeader } from './DynamicHeader/DynamicScrollableScreenContentHeader';
import { isScreenHeaderPropDynamic } from './DynamicHeader/dynamicHeaderUtils';
import { type ScreenContentTransition, ScreenContentWrapper } from './ScreenContentWrapper';
import { ScreenFloatingInsetsContext } from './ScreenFloatingInsets';
import { SideActionHost } from './SideBar/SideActionHost';
import { SideActionProvider } from './SideBar/SideActionProvider';

export type ScreenProps = {
    children: ReactNode;
    header?: ReactNode;
    // Lets the content scroll under the header where the floating layout is enabled. A screen
    // that is not scrollable has to apply `useScreenFloatingInsets` inside its own list.
    isHeaderFloating?: boolean;
    footer?: ReactNode;
    // The same as `isHeaderFloating`, for the footer.
    isFooterFloating?: boolean;
    footerHorizontalPadding?: NativeSpacing;
    keyboardToolbarComponent?: ReactNode;
    keyboardToolbarHostName?: string;
    systemThemeStyle?: 'dark' | 'light';
    isScrollable?: boolean;
    backgroundColor?: Color;
    noHorizontalPadding?: boolean;
    noBottomPadding?: boolean;
    focusedInputBottomOffset?: number;
    isFooterKeyboardAware?: boolean;
    hasBottomInset?: boolean;
    refreshControl?: ScrollViewProps['refreshControl'];
    containerStyle?: ViewProps['style'];
    // Animates the content when the header changes its height.
    contentTransition?: ScreenContentTransition;
} & RequireOneOrNone<{
    keyboardToolbarComponent?: ReactNode;
    keyboardToolbarHostName?: string;
}>;

const screenContainerStyle = prepareNativeStyle<{
    backgroundColor: Color;
    paddingTop: number;
}>((utils, { backgroundColor, paddingTop }) => ({
    flex: 1,
    backgroundColor: utils.colors[backgroundColor],
    paddingTop,
}));

const floatingHeaderStyle = prepareNativeStyle<{ top: number }>((_, { top }) => ({
    zIndex: 1,
    position: 'absolute',
    top,
    left: 0,
    right: 0,
}));

const animatedContentStyle = prepareNativeStyle(() => ({
    flex: 1,
}));

const screenContentStyle = prepareNativeStyle<{
    insets: EdgeInsets;
    horizontalPadding: number;
    applyBottomInset: boolean;
    bottomPadding: number;
}>((_, { insets, horizontalPadding, applyBottomInset, bottomPadding }) => {
    const { left, right, bottom } = insets;
    const bottomInset = applyBottomInset ? bottom : 0;

    return {
        flexGrow: 1,
        paddingLeft: left + horizontalPadding,
        paddingRight: right + horizontalPadding,
        paddingBottom: bottomInset + bottomPadding,
    };
});

const screenFooterStyle = prepareNativeStyle<{
    insets: EdgeInsets;
    bottomInset: number;
    horizontalPadding: number;
    isFloating: boolean;
}>((_, { insets, bottomInset, horizontalPadding, isFloating }) => ({
    paddingBottom: bottomInset,
    paddingLeft: insets.left + horizontalPadding,
    paddingRight: insets.right + horizontalPadding,
    extend: {
        condition: isFloating,
        style: {
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
        },
    },
}));

export const Screen = ({
    children,
    header,
    isHeaderFloating = false,
    footer,
    isFooterFloating = false,
    footerHorizontalPadding,
    keyboardToolbarComponent,
    keyboardToolbarHostName,
    refreshControl,
    containerStyle,
    systemThemeStyle,
    isScrollable = true,
    backgroundColor = 'surfaceFillPage',
    noHorizontalPadding = false,
    noBottomPadding = false,
    focusedInputBottomOffset,
    isFooterKeyboardAware = true,
    hasBottomInset = true,
    contentTransition,
}: ScreenProps) => {
    const contentLayoutTransition = useMemo(
        () =>
            contentTransition &&
            LinearTransition.duration(contentTransition.duration).easing(contentTransition.easing),
        [contentTransition],
    );
    const [headerHeight, setHeaderHeight] = useState<number>();
    const [footerHeight, setFooterHeight] = useState(0);
    const [keyboardToolbarHeight, setKeyboardToolbarHeight] = useState(0);
    const {
        applyStyle,
        utils: { spacings },
    } = useNativeStyles();

    const insets = useBannerAwareSafeAreaInsets();
    const { isBottomInsetApplicable, floatingTabBarHeight } = useBottomInsets();
    const activeKeyboardToolbarHeight = keyboardToolbarComponent ? keyboardToolbarHeight : 0;

    const horizontalPadding = noHorizontalPadding ? 0 : spacings.sp16;
    const applyBottomInset = isBottomInsetApplicable && hasBottomInset;
    const systemBarsStyle = useAndroidNavigationBarStyle({ backgroundColor });

    const isMessageBannerDisplayed = useSelector(selectIsAnyBannerMessageActive);

    const { name } = useRoute();

    // We have to extract dynamic header props from header prop. While not ideal, this allows us to only send one header prop to the screen.
    const dynamicHeaderProps = ((): DynamicScreenHeaderProps | null => {
        if (isScreenHeaderPropDynamic(header)) {
            return header.props;
        }

        return null;
    })();

    const shouldRenderDynamicScrollableHeader =
        isScreenHeaderPropDynamic(header) && !dynamicHeaderProps?.isCompactOnly;

    const topInset = isMessageBannerDisplayed ? 0 : Math.max(insets.top, spacings.sp8);
    const {
        shouldFloatHeader,
        isHeaderOutOfFlow,
        shouldFloatFooter,
        containerTopInset,
        topEdgeFade,
        scrollInsets,
        floatingInsets,
    } = getScreenLayout({
        hasFloatingLayout,
        isScrollable,
        safeAreaTop: topInset,
        hasHeader: !!header,
        isHeaderFloating,
        isHeaderDynamic: !!dynamicHeaderProps,
        headerHeight,
        hasFooter: !!footer,
        isFooterFloating,
        footerHeight,
        floatingTabBarHeight,
    });
    // The height of a floating footer is kept free instead of the padding.
    const bottomPadding = noBottomPadding || shouldFloatFooter ? 0 : spacings.sp16;

    const content = (
        <ScreenContentWrapper
            isScrollable={isScrollable}
            hasHeader={!!header && !isHeaderOutOfFlow}
            topInset={scrollInsets.top}
            topInsetTransition={isHeaderOutOfFlow ? contentTransition : undefined}
            scrollIndicatorBottomInset={
                applyBottomInset && !footer ? insets.bottom : scrollInsets.bottom
            }
            focusedInputBottomOffset={focusedInputBottomOffset}
            refreshControl={refreshControl}
            isDynamicHeader={isScreenHeaderPropDynamic(header)}
        >
            {shouldRenderDynamicScrollableHeader && (
                <DynamicScrollableScreenContentHeader {...dynamicHeaderProps} />
            )}
            <Box
                style={applyStyle(screenContentStyle, {
                    insets,
                    applyBottomInset: applyBottomInset && !footer,
                    horizontalPadding,
                    bottomPadding: bottomPadding + scrollInsets.bottom,
                })}
            >
                <ScreenFloatingInsetsContext.Provider value={floatingInsets}>
                    {children}
                </ScreenFloatingInsetsContext.Provider>
            </Box>
        </ScreenContentWrapper>
    );

    const screen = (
        <DynamicHeaderProvider scrollThreshold={dynamicHeaderProps?.scrollThreshold}>
            <View
                accessible
                style={[
                    applyStyle(screenContainerStyle, {
                        backgroundColor,
                        paddingTop: containerTopInset,
                    }),
                    containerStyle,
                ]}
                testID={`@screen/${name}`}
            >
                <SystemBars style={systemThemeStyle ?? systemBarsStyle} />
                {shouldFloatHeader ? (
                    <View
                        pointerEvents="box-none"
                        style={
                            isHeaderOutOfFlow
                                ? applyStyle(floatingHeaderStyle, { top: topInset })
                                : undefined
                        }
                        onLayout={event => setHeaderHeight(event.nativeEvent.layout.height)}
                    >
                        {header}
                    </View>
                ) : (
                    header
                )}
                <SideActionHost />
                {contentLayoutTransition ? (
                    <AnimatedView
                        // A floating header leaves this frame alone and moves the top inset instead.
                        layout={shouldFloatHeader ? undefined : contentLayoutTransition}
                        style={applyStyle(animatedContentStyle)}
                    >
                        {content}
                    </AnimatedView>
                ) : (
                    content
                )}
                {footer && (
                    <KeyboardStickyView
                        enabled={isFooterKeyboardAware}
                        offset={{ opened: -activeKeyboardToolbarHeight }}
                        pointerEvents={shouldFloatFooter ? 'box-none' : 'auto'}
                        style={applyStyle(screenFooterStyle, {
                            insets,
                            bottomInset: applyBottomInset ? insets.bottom : floatingTabBarHeight,
                            horizontalPadding: footerHorizontalPadding
                                ? spacings[footerHorizontalPadding]
                                : 0,
                            isFloating: shouldFloatFooter,
                        })}
                        onLayout={
                            shouldFloatFooter
                                ? event => setFooterHeight(event.nativeEvent.layout.height)
                                : undefined
                        }
                    >
                        {footer}
                    </KeyboardStickyView>
                )}
                {!!keyboardToolbarComponent && !keyboardToolbarHostName && (
                    <KeyboardToolbar onHeightChange={setKeyboardToolbarHeight}>
                        {keyboardToolbarComponent}
                    </KeyboardToolbar>
                )}
                {keyboardToolbarHostName !== undefined && !keyboardToolbarComponent && (
                    <KeyboardToolbarHost name={keyboardToolbarHostName} />
                )}
                {topEdgeFade && (
                    <ScreenTopEdgeFade {...topEdgeFade} backgroundColor={backgroundColor} />
                )}
            </View>
        </DynamicHeaderProvider>
    );

    return <SideActionProvider>{screen}</SideActionProvider>;
};
