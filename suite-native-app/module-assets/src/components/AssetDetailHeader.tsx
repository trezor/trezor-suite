import { VStack } from '@suite-native/atoms';

import { AssetDetailBalanceSection } from './AssetDetailBalanceSection';
import { AssetDetailDiscoveryFailedBanner } from './AssetDetailDiscoveryFailedBanner';
import { AssetDetailEarnSection } from './AssetDetailEarnSection';
import { AssetDetailHiddenBanner } from './AssetDetailHiddenBanner';
import { AssetDetailLimitedHistoryBanner } from './AssetDetailLimitedHistoryBanner';
import { AssetDetailPriceSection } from './AssetDetailPriceSection';
import { AssetDetailStakingBanner } from './AssetDetailStakingBanner';
import { AssetDetailYieldBanner } from './AssetDetailYieldBanner';
import { AssetDetailYieldPositionSection } from './AssetDetailYieldPositionSection';

export const AssetDetailHeader = () => (
    <VStack spacing="sp20">
        <AssetDetailDiscoveryFailedBanner />
        <AssetDetailHiddenBanner />
        <AssetDetailPriceSection />
        <AssetDetailBalanceSection />
        <AssetDetailEarnSection />
        <AssetDetailYieldPositionSection />
        <AssetDetailStakingBanner />
        <AssetDetailYieldBanner />
        <AssetDetailLimitedHistoryBanner />
    </VStack>
);
