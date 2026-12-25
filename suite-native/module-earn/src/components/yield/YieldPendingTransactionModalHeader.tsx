import { useState } from 'react';
import {
    Extrapolation,
    interpolate,
    runOnJS,
    useAnimatedReaction,
    useAnimatedStyle,
} from 'react-native-reanimated';

import { useBottomSheet } from '@gorhom/bottom-sheet';

import {
    AnimatedView,
    BottomSheetGrabber,
    Box,
    HStack,
    PressableOpacity,
    Text,
} from '@suite-native/atoms';
import { Icon } from '@suite-native/icons';
import { Translation, type TxKeyPath, useTranslate } from '@suite-native/intl';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { modalSnap } from './YieldPendingTransactionModalConstants';

type YieldPendingTransactionModalHeaderProps = {
    titleId: TxKeyPath;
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
    titleId,
}: YieldPendingTransactionModalHeaderProps) => {
    const { applyStyle } = useNativeStyles();
    const { translate } = useTranslate();
    const { animatedIndex, collapse, expand } = useBottomSheet();
    const [isExpanded, setIsExpanded] = useState(true);

    useAnimatedReaction(
        () => animatedIndex.value >= modalSnap.indexMidpoint,
        (expanded, previous) => {
            if (expanded !== previous) {
                runOnJS(setIsExpanded)(expanded);
            }
        },
    );

    const caretAnimatedStyle = useAnimatedStyle(() => {
        const rotation = interpolate(
            animatedIndex.value,
            [modalSnap.collapsedIndex, modalSnap.expandedIndex],
            [180, 0],
            Extrapolation.CLAMP,
        );

        return {
            transform: [{ rotateZ: `${rotation}deg` }],
        };
    });

    const handleToggleSheet = () => {
        if (isExpanded) {
            collapse();
        } else {
            expand();
        }
    };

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
                <Box flexShrink={1}>
                    <Text variant="headline-sm">
                        <Translation id={titleId} />
                    </Text>
                </Box>
                <PressableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={translate(
                        isExpanded ? 'earn.hideTransactionDetails' : 'earn.showTransactionDetails',
                    )}
                    accessibilityState={{ expanded: isExpanded }}
                    onPress={handleToggleSheet}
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
