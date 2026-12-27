import { View } from 'react-native';

import { PressableOpacity, TITLE_MAX_FONT_MULTIPLIER, Text } from '@suite-native/atoms';
import { Icon, type IconName } from '@suite-native/icons';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { SIDE_BUTTON_SIZE } from '../utils/sideBarLayout';

type TabBarItemProps = {
    isSideTab?: boolean;
    isFocused: boolean;
    onPress: () => void;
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

const tabBarItemContainerStyle = prepareNativeStyle(utils => ({
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: utils.spacings.sp8,
}));

export const TabBarItem = ({
    isFocused,
    isSideTab = false,
    onPress,
    iconName,
    focusedIconName,
    title,
    testID,
}: TabBarItemProps) => {
    const { applyStyle } = useNativeStyles();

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
        >
            <View style={isSideTab ? undefined : applyStyle(tabBarItemContainerStyle)}>
                <Icon
                    name={isFocused ? focusedIconName : iconName}
                    size="large"
                    color={isFocused ? 'contentBrand' : 'contentDisabled'}
                />
                {!isSideTab && title && (
                    <Text
                        maxFontSizeMultiplier={TITLE_MAX_FONT_MULTIPLIER}
                        numberOfLines={1}
                        variant="body-xs"
                        textAlign="center"
                        color={isFocused ? 'contentBrand' : 'contentDisabled'}
                        testID={`@tabBar/${testID}/title`}
                    >
                        {title}
                    </Text>
                )}
            </View>
        </PressableOpacity>
    );
};
