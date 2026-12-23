import { View } from 'react-native';

import {
    PressableOpacity,
    TITLE_MAX_FONT_MULTIPLIER,
    Text,
    isLiquidGlassAvailable,
} from '@suite-native/atoms';
import { Icon, type IconName } from '@suite-native/icons';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

type TabBarItemProps = {
    isFocused: boolean;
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

const tabBarItemContainerStyle = prepareNativeStyle(utils => ({
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: isLiquidGlassAvailable ? utils.spacings.sp6 : utils.spacings.sp8,
    paddingBottom: isLiquidGlassAvailable ? utils.spacings.sp6 : 0,
}));

export const TabBarItem = ({
    isFocused,
    onPress,
    iconName,
    focusedIconName,
    title,
    testID,
}: TabBarItemProps) => {
    const { applyStyle } = useNativeStyles();

    const inactiveColor = isLiquidGlassAvailable ? 'contentSecondary' : 'contentDisabled';

    return (
        <PressableOpacity
            accessibilityRole={isLiquidGlassAvailable ? 'tab' : 'button'}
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
            <View style={applyStyle(tabBarItemContainerStyle)}>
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
