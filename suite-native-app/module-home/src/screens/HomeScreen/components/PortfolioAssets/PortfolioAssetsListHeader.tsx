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
        <AccountsRediscoveryNeededWarning marginBottom="sp16" />
        {isNewBannerVisible && <PortfolioAssetsNewBanner />}
    </>
);
