import { type LayoutChangeEvent, View } from 'react-native';

import {
    PressableOpacity,
    TITLE_MAX_FONT_MULTIPLIER,
    Text,
    isLiquidGlassAvailable,
} from '@suite-native/atoms';
import { Icon, type IconName } from '@suite-native/icons';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { SIDE_BUTTON_SIZE } from '../utils/sideBarLayout';

type TabBarItemProps = {
    isSideTab?: boolean;
    isFocused: boolean;
    isFloating?: boolean;
    onPress: () => void;
    onLayout?: (event: LayoutChangeEvent) => void;
    iconName: IconName;
    focusedIconName: IconName;
    title?: string;
    testID: string;
};

const sideTabItemStyle = prepareNativeStyle<{ isFocused: boolean }>((utils, { isFocused }) => ({
    width: SIDE_BUTTON_SIZE,
    height: SIDE_BUTTON_SIZE,
    borderRadius: utils.borders.radii.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: isFocused ? utils.colors.elementFillBrandSofter : 'transparent',
}));

const tabBarItemStyle = prepareNativeStyle(({ spacings }) => ({
    flexGrow: 1,
    flexShrink: 1,
    minWidth: spacings.sp48,
    paddingHorizontal: spacings.sp2,
    alignItems: 'center',
    justifyContent: 'center',
}));

const tabBarItemContainerStyle = prepareNativeStyle<{ isFloating: boolean }>(
    (utils, { isFloating }) => ({
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: utils.spacings.sp8,
        extend: {
            condition: isFloating,
            style: {
                paddingTop: utils.spacings.sp6,
                paddingBottom: utils.spacings.sp6,
            },
        },
    }),
);

export const TabBarItem = ({
    isFocused,
    isSideTab = false,
    isFloating = false,
    onPress,
    onLayout,
    iconName,
    focusedIconName,
    title,
    testID,
}: TabBarItemProps) => {
    const { applyStyle } = useNativeStyles();

    // The disabled color is too faint over the glass of the floating and side tab bars.
    const isOverGlass = isFloating || (isSideTab && isLiquidGlassAvailable);
    const inactiveColor = isOverGlass ? 'contentSecondary' : 'contentDisabled';

    return (
        <PressableOpacity
            accessibilityRole="button"
            accessibilityLabel={title}
            accessibilityState={isFocused ? { selected: true } : {}}
            onPress={() => {
                /*
             Calling in a function prevents Animation warning in iOS simulator
             see https://github.com/react-navigation/react-navigation/issues/7839#issuecomment-829438793
             */
                onPress();
            }}
            style={
                isSideTab
                    ? applyStyle(sideTabItemStyle, { isFocused })
                    : applyStyle(tabBarItemStyle)
            }
            testID={`@tabBar/${testID}`}
            onLayout={onLayout}
        >
            <View
                style={isSideTab ? undefined : applyStyle(tabBarItemContainerStyle, { isFloating })}
            >
                <Icon
                    name={isFocused ? focusedIconName : iconName}
                    size="large"
                    color={isFocused ? 'contentBrand' : inactiveColor}
                />
                {!isSideTab && title && (
                    <Text
                        maxFontSizeMultiplier={TITLE_MAX_FONT_MULTIPLIER}
                        numberOfLines={1}
                        variant="body-xs"
                        textAlign="center"
                        color={isFocused ? 'contentBrand' : inactiveColor}
                        testID={`@tabBar/${testID}/title`}
                    >
                        {title}
                    </Text>
                )}
            </View>
        </PressableOpacity>
    );
};
