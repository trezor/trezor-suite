import { Box } from '@suite-native/atoms';
import { AccountsRediscoveryNeededWarning } from '@suite-native/discovery';

import { PortfolioAssetsHeader } from './PortfolioAssetsHeader';
import { PortfolioAssetsNewBanner } from './PortfolioAssetsNewBanner';
import { PortfolioAssetsSectionHeader } from './PortfolioAssetsSectionHeader';

type PortfolioAssetsListHeaderProps = {
    isNewBannerVisible: boolean;
    onViewOptionsPress: () => void;
};

export const PortfolioAssetsListHeader = ({
    isNewBannerVisible,
    onViewOptionsPress,
}: PortfolioAssetsListHeaderProps) => (
    <>
        <PortfolioAssetsHeader />
        <PortfolioAssetsSectionHeader onViewOptionsPress={onViewOptionsPress} />
        <Box paddingHorizontal="sp16">
            <AccountsRediscoveryNeededWarning marginBottom="sp16" />
        </Box>
        {isNewBannerVisible && <PortfolioAssetsNewBanner />}
    </>
);
