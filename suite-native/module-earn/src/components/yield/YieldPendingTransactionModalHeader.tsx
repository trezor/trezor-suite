import { type ViewStyle } from 'react-native';
import { type AnimatedStyle } from 'react-native-reanimated';

import {
    AnimatedView,
    BottomSheetGrabber,
    Box,
    HStack,
    PressableOpacity,
    Text,
} from '@suite-native/atoms';
import { Icon } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

type YieldPendingTransactionModalHeaderProps = {
    caretAnimatedStyle: AnimatedStyle<ViewStyle>;
    onToggleSheet: () => void;
};

const headerStyle = prepareNativeStyle(utils => ({
    paddingHorizontal: utils.spacings.sp16,
    paddingBottom: utils.spacings.sp16,
}));

const caretButtonStyle = prepareNativeStyle(utils => ({
    padding: 14,
    borderRadius: utils.borders.radii.round,
    backgroundColor: utils.colors.elementFillNeutralSoft,
}));

export const YieldPendingTransactionModalHeader = ({
    caretAnimatedStyle,
    onToggleSheet,
}: YieldPendingTransactionModalHeaderProps) => {
    const { applyStyle } = useNativeStyles();

    return (
        <Box>
            <Box marginTop="sp8" marginBottom="sp24">
                <BottomSheetGrabber />
            </Box>
            <HStack
                style={applyStyle(headerStyle)}
                alignItems="center"
                justifyContent="space-between"
            >
                <Text variant="headline-sm">
                    <Translation id="earn.confirmingTransaction" />
                </Text>
                <PressableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Toggle pending transaction details"
                    onPress={onToggleSheet}
                    style={applyStyle(caretButtonStyle)}
                >
                    <AnimatedView style={caretAnimatedStyle}>
                        <Icon name="caretDown" color="contentPrimary" size="mediumLarge" />
                    </AnimatedView>
                </PressableOpacity>
            </HStack>
        </Box>
    );
};
