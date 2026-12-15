import { type DeviceKey } from '@suite-common/suite-types';
import { VStack } from '@suite-native/atoms';

import { AssetDetailBalanceSection } from './AssetDetailBalanceSection';
import { AssetDetailDiscoveryFailedBanner } from './AssetDetailDiscoveryFailedBanner';
import { AssetDetailEarnSection } from './AssetDetailEarnSection';
import { AssetDetailHiddenBanner } from './AssetDetailHiddenBanner';
import { AssetDetailPriceSection } from './AssetDetailPriceSection';
import { AssetDetailStakingBanner } from './AssetDetailStakingBanner';
import { AssetDetailYieldBanner } from './AssetDetailYieldBanner';
import { AssetDetailYieldPositionSection } from './AssetDetailYieldPositionSection';

type AssetDetailHeaderProps = {
    deviceKey: DeviceKey | undefined;
};

export const AssetDetailHeader = ({ deviceKey }: AssetDetailHeaderProps) => (
    <VStack spacing="sp20">
        <AssetDetailDiscoveryFailedBanner deviceKey={deviceKey} />
        <AssetDetailHiddenBanner deviceKey={deviceKey} />
        <AssetDetailPriceSection deviceKey={deviceKey} />
        <AssetDetailBalanceSection deviceKey={deviceKey} />
        <AssetDetailEarnSection deviceKey={deviceKey} />
        <AssetDetailYieldPositionSection deviceKey={deviceKey} />
        <AssetDetailStakingBanner deviceKey={deviceKey} />
        <AssetDetailYieldBanner deviceKey={deviceKey} />
    </VStack>
);
