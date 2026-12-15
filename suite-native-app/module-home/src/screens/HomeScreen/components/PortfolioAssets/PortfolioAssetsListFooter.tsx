import { type DeviceKey } from '@suite-common/suite-types';
import { Box, VStack } from '@suite-native/atoms';
import { ReferAFriendCard } from '@suite-native/refer-a-friend';

import { PortfolioAssetsFeedback } from './PortfolioAssetsFeedback';
import { PortfolioAssetsLoadingSkeleton } from './PortfolioAssetsLoadingSkeleton';
import { PortfolioAssetsShowMore } from './PortfolioAssetsShowMore';

type PortfolioAssetsListFooterProps = {
    deviceKey: DeviceKey | undefined;
    isListExpanded: boolean;
    isListEmpty: boolean;
    isFoldable: boolean;
    isLoadingSkeletonVisible: boolean;
    onShowMorePress: () => void;
};

export const PortfolioAssetsListFooter = ({
    deviceKey,
    isListExpanded,
    isListEmpty,
    isFoldable,
    isLoadingSkeletonVisible,
    onShowMorePress,
}: PortfolioAssetsListFooterProps) => (
    <VStack spacing="sp16" paddingBottom="sp16">
        <Box>
            {isLoadingSkeletonVisible && (
                <PortfolioAssetsLoadingSkeleton isFirst={isListEmpty} isLast={!isFoldable} />
            )}
            <PortfolioAssetsShowMore isExpanded={isListExpanded} onPress={onShowMorePress} />
        </Box>
        {!isListEmpty && <PortfolioAssetsFeedback deviceKey={deviceKey} />}
        <ReferAFriendCard deviceKey={deviceKey} />
    </VStack>
);
