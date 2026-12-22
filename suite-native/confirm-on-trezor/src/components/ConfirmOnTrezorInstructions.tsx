import { Box, Text, VStack, useBannerAwareSafeAreaInsets } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { useSideBarEdge } from '@suite-native/navigation';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { ConfirmOnTrezorAnimation } from './ConfirmOnTrezorAnimation';

const containerStyle = prepareNativeStyle<{ left: number; right: number }>(
    (_, { left, right }) => ({
        paddingLeft: left,
        paddingRight: right,
        marginTop: '25%',
    }),
);

export const ConfirmOnTrezorInstructions = () => {
    const { applyStyle } = useNativeStyles();
    const sideBarEdge = useSideBarEdge();
    const insets = useBannerAwareSafeAreaInsets();

    return (
        <VStack
            flex={1}
            alignItems="center"
            spacing="sp20"
            style={applyStyle(containerStyle, sideBarEdge ? insets : { left: 0, right: 0 })}
        >
            {/* TODO: Replace with the new animation */}
            <ConfirmOnTrezorAnimation />
            <Box>
                <Text variant="headline-sm" textAlign="center">
                    <Translation id="device.continueOnTrezor.title" />
                </Text>
                <Text variant="body-sm" textAlign="center">
                    <Translation id="device.continueOnTrezor.subtitle" />
                </Text>
            </Box>
        </VStack>
    );
};
