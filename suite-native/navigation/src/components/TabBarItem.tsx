import { View } from 'react-native';

import { PressableOpacity, TITLE_MAX_FONT_MULTIPLIER, Text } from '@suite-native/atoms';
import { Icon, type IconName } from '@suite-native/icons';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

type TabBarItemProps = {
    isFocused: boolean;
    isFloating?: boolean;
    onPress: () => void;
    iconName: IconName;
    focusedIconName: IconName;
    title?: string;
    testID: string;
};

const tabBarItemStyle = prepareNativeStyle(_ => ({
    flex: 1,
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
    isFloating = false,
    onPress,
    iconName,
    focusedIconName,
    title,
    testID,
}: TabBarItemProps) => {
    const { applyStyle } = useNativeStyles();

    // The disabled color is too faint over the glass of the floating tab bar.
    const inactiveColor = isFloating ? 'contentSecondary' : 'contentDisabled';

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
            style={applyStyle(tabBarItemStyle)}
            testID={`@tabBar/${testID}`}
        >
            <View style={applyStyle(tabBarItemContainerStyle, { isFloating })}>
                <Icon
                    name={isFocused ? focusedIconName : iconName}
                    size="large"
                    color={isFocused ? 'contentBrand' : inactiveColor}
                />
                {title && (
                    <Text
                        maxFontSizeMultiplier={TITLE_MAX_FONT_MULTIPLIER}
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
