import { useState } from 'react';

import { useNavigation } from '@react-navigation/native';
import { type NativeStackNavigationProp } from '@react-navigation/native-stack';

import {
    AnimatedPressable,
    Box,
    GlassBackground,
    isLiquidGlassAvailable,
    useButtonPressAnimatedStyles,
} from '@suite-native/atoms';
import { Icon } from '@suite-native/icons';
import {
    ActivityCenterStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
} from '@suite-native/navigation';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { NotificationDot } from './NotificationDot';

type ActivityCenterButtonProps = {
    accessibilityLabel: string;
    hasUnseenNotifications?: boolean;
};

const BUTTON_SIZE = 56;

const buttonStyle = prepareNativeStyle(utils => ({
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: utils.borders.radii.round,
    extend: {
        condition: !isLiquidGlassAvailable,
        style: {
            backgroundColor: utils.colors.surfaceFillAction,
            borderRadius: utils.borders.radii.r16,
            borderWidth: utils.borders.widths.small,
            borderColor: utils.colors.surfaceBorderAction,
            ...utils.boxShadows.small,
        },
    },
}));

const dotWrapperStyle = prepareNativeStyle(() => ({
    position: 'absolute',
    top: 16,
    right: 17,
}));

export const ActivityCenterButton = ({
    accessibilityLabel,
    hasUnseenNotifications = false,
}: ActivityCenterButtonProps) => {
    const [isPressed, setIsPressed] = useState(false);
    const { applyStyle } = useNativeStyles();
    const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

    const animatedPressStyles = useButtonPressAnimatedStyles(
        isPressed,
        false,
        isLiquidGlassAvailable ? 'transparent' : 'surfaceFillAction',
        isLiquidGlassAvailable ? 'elementFillNeutralSoft' : 'surfaceFillActionPressed',
    );

    const handlePress = () =>
        navigation.navigate(RootStackRoutes.ActivityCenterStack, {
            screen: ActivityCenterStackRoutes.ActivityCenter,
        });

    return (
        <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            onPress={handlePress}
            onPressIn={() => setIsPressed(true)}
            onPressOut={() => setIsPressed(false)}
            style={[...animatedPressStyles, applyStyle(buttonStyle)]}
        >
            <GlassBackground shape="capsule" />
            <Icon name="bell" size="large" color="contentPrimary" />
            {hasUnseenNotifications && (
                <Box style={applyStyle(dotWrapperStyle)}>
                    <NotificationDot />
                </Box>
            )}
        </AnimatedPressable>
    );
};
