import { AnimatedChevron, PressableOpacity, Text, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { PortfolioAssetsLoader } from './PortfolioAssetsLoader';

const rowStyle = prepareNativeStyle(utils => ({
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: utils.spacings.sp16,
}));

type PortfolioAssetsShowMoreButtonProps = {
    isExpanded: boolean;
    isLoading: boolean;
    onPress: () => void;
};

export const PortfolioAssetsShowMoreButton = ({
    isExpanded,
    isLoading,
    onPress,
}: PortfolioAssetsShowMoreButtonProps) => {
    const { applyStyle } = useNativeStyles();

    return (
        <PressableOpacity
            onPress={onPress}
            style={applyStyle(rowStyle)}
            accessibilityRole="button"
            testID="@home/portfolio-assets/show-more"
        >
            <VStack spacing="sp4">
                <Text variant="body-md-strong" color="contentSecondary">
                    <Translation
                        id={
                            isExpanded ? 'moduleHome.assets.showLess' : 'moduleHome.assets.showMore'
                        }
                    />
                </Text>
                {isLoading && <PortfolioAssetsLoader />}
            </VStack>
            <AnimatedChevron isExpanded={isExpanded} size="medium" color="contentSecondary" />
        </PressableOpacity>
    );
};
