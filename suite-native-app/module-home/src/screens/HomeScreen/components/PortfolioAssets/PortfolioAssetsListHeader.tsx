import { type DeviceKey } from '@suite-common/suite-types';
import { AccountsRediscoveryNeededWarning } from '@suite-native/discovery';

import { PortfolioAssetsHeader } from './PortfolioAssetsHeader';
import { PortfolioAssetsNewBanner } from './PortfolioAssetsNewBanner';
import { PortfolioAssetsSectionHeader } from './PortfolioAssetsSectionHeader';

type PortfolioAssetsListHeaderProps = {
    deviceKey: DeviceKey | undefined;
    isNewBannerVisible: boolean;
    onViewOptionsPress: () => void;
};

export const PortfolioAssetsListHeader = ({
    deviceKey,
    isNewBannerVisible,
    onViewOptionsPress,
}: PortfolioAssetsListHeaderProps) => (
    <>
        <PortfolioAssetsHeader deviceKey={deviceKey} />
        <PortfolioAssetsSectionHeader onViewOptionsPress={onViewOptionsPress} />
        <AccountsRediscoveryNeededWarning deviceKey={deviceKey} marginBottom="sp16" />
        {isNewBannerVisible && <PortfolioAssetsNewBanner />}
    </>
);
