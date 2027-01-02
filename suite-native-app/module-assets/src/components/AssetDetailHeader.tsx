import { useSelector } from 'react-redux';

import { VStack } from '@suite-native/atoms';
import { selectIsRegionRestricted } from '@suite-native/regions';

import { AssetDetailBalanceSection } from './AssetDetailBalanceSection';
import { AssetDetailDiscoveryFailedBanner } from './AssetDetailDiscoveryFailedBanner';
import { AssetDetailEarnSection } from './AssetDetailEarnSection';
import { AssetDetailHiddenBanner } from './AssetDetailHiddenBanner';
import { AssetDetailLimitedHistoryBanner } from './AssetDetailLimitedHistoryBanner';
import { AssetDetailPriceSection } from './AssetDetailPriceSection';
import { AssetDetailStakingBanner } from './AssetDetailStakingBanner';
import { AssetDetailYieldBanner } from './AssetDetailYieldBanner';
import { AssetDetailYieldPositionSection } from './AssetDetailYieldPositionSection';

export const AssetDetailHeader = () => {
    const isRegionRestricted = useSelector(selectIsRegionRestricted);

    return (
        <VStack spacing="sp20">
            <AssetDetailDiscoveryFailedBanner />
            <AssetDetailHiddenBanner />
            <AssetDetailPriceSection />
            <AssetDetailBalanceSection />
            <AssetDetailEarnSection />
            <AssetDetailYieldPositionSection />
            {!isRegionRestricted && <AssetDetailStakingBanner />}
            {!isRegionRestricted && <AssetDetailYieldBanner />}
            <AssetDetailLimitedHistoryBanner />
        </VStack>
    );
};
