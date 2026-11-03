import { type ComponentProps, type ReactNode, createContext, useContext, useState } from 'react';
import { type ScrollViewProps, View, type ViewProps } from 'react-native';
import { SystemBars } from 'react-native-edge-to-edge';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import { type EdgeInsets } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';

import { useRoute } from '@react-navigation/native';
import { type RequireOneOrNone } from 'type-fest';

import { selectIsAnyBannerMessageActive } from '@suite-common/message-system';
import {
    AnimatedView,
    Box,
    ScreenTopEdgeFade,
    isLiquidGlassAvailable,
    useBannerAwareSafeAreaInsets,
} from '@suite-native/atoms';
import { KeyboardToolbar, KeyboardToolbarHost } from '@suite-native/keyboard';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';
import { type Color, type NativeSpacing } from '@trezor/theme';

import { useAndroidNavigationBarStyle } from '../hooks/useAndroidNavigationBarStyle';
import { useBottomInsets } from '../hooks/useIsBottomInsetApplicable';
import { type DynamicScreenHeaderProps } from './DynamicHeader/DynamicScreenHeader';
import { DynamicHeaderProvider } from './DynamicHeader/DynamicScreenHeaderContext';
import { DynamicScrollableScreenContentHeader } from './DynamicHeader/DynamicScrollableScreenContentHeader';
import { isScreenHeaderPropDynamic } from './DynamicHeader/dynamicHeaderUtils';
import { ScreenContentWrapper } from './ScreenContentWrapper';
import { SideActionHost, SideActionProvider } from './SideNavigation';

export type ScreenProps = {
    children: ReactNode;
    header?: ReactNode;
    isHeaderFloating?: boolean;
    footer?: ReactNode;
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
    contentLayoutTransition?: ComponentProps<typeof AnimatedView>['layout'];
} & RequireOneOrNone<{
    keyboardToolbarComponent?: ReactNode;
    keyboardToolbarHostName?: string;
}>;

const FloatingHeaderHeightContext = createContext(0);

// Screens with their own scroll view apply this inset inside the list.
export const useFloatingHeaderHeight = () => useContext(FloatingHeaderHeightContext);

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
}>((_, { insets, bottomInset, horizontalPadding }) => ({
    paddingBottom: bottomInset,
    paddingLeft: insets.left + horizontalPadding,
    paddingRight: insets.right + horizontalPadding,
}));

export const Screen = ({
    children,
    header,
    isHeaderFloating = false,
    footer,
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
    contentLayoutTransition,
}: ScreenProps) => {
    const [headerHeight, setHeaderHeight] = useState(0);
    const [keyboardToolbarHeight, setKeyboardToolbarHeight] = useState(0);
    const {
        applyStyle,
        utils: { spacings },
    } = useNativeStyles();

    const insets = useBannerAwareSafeAreaInsets();
    const { isBottomInsetApplicable, floatingTabBarHeight } = useBottomInsets();
    const activeKeyboardToolbarHeight = keyboardToolbarComponent ? keyboardToolbarHeight : 0;

    const horizontalPadding = noHorizontalPadding ? 0 : spacings.sp16;
    const bottomPadding = noBottomPadding ? 0 : spacings.sp16;
    const applyBottomInset = isBottomInsetApplicable && hasBottomInset;
    // Screens with their own list handle the overlap inside that list.
    const tabBarInset = isScrollable && !footer ? floatingTabBarHeight : 0;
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
    const canFloatHeader =
        isLiquidGlassAvailable &&
        isHeaderFloating &&
        !!header &&
        !dynamicHeaderProps &&
        !refreshControl;
    // Keep the header in the normal flow until its measured height can replace it as padding.
    const isHeaderMeasured = canFloatHeader && headerHeight > 0;
    const headerInset = isHeaderMeasured ? topInset + headerHeight : 0;

    const content = (
        <ScreenContentWrapper
            isScrollable={isScrollable}
            hasHeader={!!header && !canFloatHeader}
            scrollIndicatorTopInset={headerInset}
            scrollIndicatorBottomInset={applyBottomInset && !footer ? insets.bottom : tabBarInset}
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
                    bottomPadding: bottomPadding + tabBarInset,
                })}
            >
                {canFloatHeader && !isScrollable ? (
                    <FloatingHeaderHeightContext.Provider value={headerInset}>
                        {children}
                    </FloatingHeaderHeightContext.Provider>
                ) : (
                    children
                )}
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
                        paddingTop: isHeaderMeasured ? 0 : topInset,
                    }),
                    containerStyle,
                ]}
                testID={`@screen/${name}`}
            >
                <SystemBars style={systemThemeStyle ?? systemBarsStyle} />
                {canFloatHeader ? (
                    <View
                        pointerEvents="box-none"
                        style={
                            isHeaderMeasured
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
                {contentLayoutTransition ? (
                    <AnimatedView
                        layout={contentLayoutTransition}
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
                        style={applyStyle(screenFooterStyle, {
                            insets,
                            bottomInset: applyBottomInset ? insets.bottom : floatingTabBarHeight,
                            horizontalPadding: footerHorizontalPadding
                                ? spacings[footerHorizontalPadding]
                                : 0,
                        })}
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
                {isHeaderMeasured && (
                    <ScreenTopEdgeFade
                        solidHeight={topInset}
                        fadeHeight={headerHeight}
                        backgroundColor={backgroundColor}
                    />
                )}
                <SideActionHost />
            </View>
        </DynamicHeaderProvider>
    );

    return <SideActionProvider>{screen}</SideActionProvider>;
};
