import { useEffect } from 'react';
import { Pressable } from 'react-native';

import { useNavigation } from '@react-navigation/native';

import { Box, GlassBackground, HStack, isLiquidGlassAvailable } from '@suite-native/atoms';
import { Icon } from '@suite-native/icons';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { SCREEN_HEADER_HEIGHT } from '../constants';
import { DeviceSwitchContent } from './DeviceSwitchContent';
import { useDeviceManager } from '../hooks/useDeviceManager';

const switchStyle = prepareNativeStyle(utils => ({
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: SCREEN_HEADER_HEIGHT,
    paddingVertical: utils.spacings.sp8,
    paddingHorizontal: utils.spacings.sp16,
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

const switchWrapperStyle = prepareNativeStyle(_ => ({
    flex: 1,
    zIndex: 10,
}));

export const DeviceSwitch = () => {
    const navigation = useNavigation();
    const { applyStyle } = useNativeStyles();

    const { setIsDeviceManagerVisible, isDeviceManagerVisible } = useDeviceManager();

    const toggleDeviceManager = () => {
        setIsDeviceManagerVisible(!isDeviceManagerVisible);
    };

    useEffect(
        () => navigation.addListener('blur', () => setIsDeviceManagerVisible(false)),
        [navigation, setIsDeviceManagerVisible],
    );

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: isDeviceManagerVisible }}
            onPress={toggleDeviceManager}
            style={applyStyle(switchWrapperStyle)}
            testID="@device-manager/device-switch"
        >
            <HStack justifyContent="space-between" alignItems="center" spacing="sp16">
                <Box style={applyStyle(switchStyle)}>
                    <GlassBackground shape="capsule" />
                    <DeviceSwitchContent />
                    <Icon name="caretUpDown" color="contentPrimary" />
                </Box>
            </HStack>
        </Pressable>
    );
};
