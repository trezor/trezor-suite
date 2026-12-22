import { type ComponentProps, type ReactNode, useId, useState } from 'react';
import { type ScrollViewProps, View, type ViewProps } from 'react-native';
import { SystemBars } from 'react-native-edge-to-edge';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import { type EdgeInsets } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';

import { useRoute } from '@react-navigation/native';
import { type RequireOneOrNone } from 'type-fest';

import { selectIsAnyBannerMessageActive } from '@suite-common/message-system';
import { AnimatedView, Box, useBannerAwareSafeAreaInsets } from '@suite-native/atoms';
import { KeyboardToolbar, KeyboardToolbarHost } from '@suite-native/keyboard';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';
import { type Color, type NativeSpacing } from '@trezor/theme';

import { useAndroidNavigationBarStyle } from '../hooks/useAndroidNavigationBarStyle';
import { useIsBottomInsetApplicable } from '../hooks/useIsBottomInsetApplicable';
import { type DynamicScreenHeaderProps } from './DynamicHeader/DynamicScreenHeader';
import { DynamicHeaderProvider } from './DynamicHeader/DynamicScreenHeaderContext';
import { DynamicScrollableScreenContentHeader } from './DynamicHeader/DynamicScrollableScreenContentHeader';
import { isScreenHeaderPropDynamic } from './DynamicHeader/dynamicHeaderUtils';
import { ScreenContentWrapper } from './ScreenContentWrapper';
import { SideActionContext, SideActionHost, useSideNavigation } from './SideNavigation';

export type ScreenProps = {
    children: ReactNode;
    header?: ReactNode;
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

const screenContainerStyle = prepareNativeStyle<{
    backgroundColor: Color;
    insets: EdgeInsets;
    isMessageBannerDisplayed: boolean;
}>((utils, { backgroundColor, insets, isMessageBannerDisplayed }) => ({
    flex: 1,
    backgroundColor: utils.colors[backgroundColor],
    paddingTop: Math.max(insets.top, utils.spacings.sp8),
    extend: [
        {
            // If the message banner is displayed, the top padding has to be equal to 0
            // to render the app content right under the banner.
            condition: isMessageBannerDisplayed,
            style: {
                paddingTop: 0,
            },
        },
    ],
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
    applyBottomInset: boolean;
    horizontalPadding: number;
}>((_, { insets, applyBottomInset, horizontalPadding }) => ({
    paddingBottom: applyBottomInset ? insets.bottom : 0,
    paddingLeft: insets.left + horizontalPadding,
    paddingRight: insets.right + horizontalPadding,
}));

export const Screen = ({
    children,
    header,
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
    const [keyboardToolbarHeight, setKeyboardToolbarHeight] = useState(0);
    const {
        applyStyle,
        utils: { spacings },
    } = useNativeStyles();

    const insets = useBannerAwareSafeAreaInsets();
    const edge = useSideNavigation();
    const actionHost = useId();
    const isBottomInsetApplicable = useIsBottomInsetApplicable();
    const activeKeyboardToolbarHeight = keyboardToolbarComponent ? keyboardToolbarHeight : 0;

    const horizontalPadding = noHorizontalPadding ? 0 : spacings.sp16;
    const bottomPadding = noBottomPadding ? 0 : spacings.sp16;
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

    const content = (
        <ScreenContentWrapper
            isScrollable={isScrollable}
            hasHeader={!!header}
            scrollIndicatorBottomInset={applyBottomInset && !footer ? insets.bottom : 0}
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
                    bottomPadding,
                })}
            >
                {children}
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
                        insets,
                        isMessageBannerDisplayed,
                    }),
                    containerStyle,
                ]}
                testID={`@screen/${name}`}
            >
                <SystemBars style={systemThemeStyle ?? systemBarsStyle} />
                {header}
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
                            applyBottomInset,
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
                {edge && <SideActionHost name={actionHost} edge={edge} />}
            </View>
        </DynamicHeaderProvider>
    );

    return (
        <SideActionContext.Provider value={edge ? actionHost : null}>
            {screen}
        </SideActionContext.Provider>
    );
};
