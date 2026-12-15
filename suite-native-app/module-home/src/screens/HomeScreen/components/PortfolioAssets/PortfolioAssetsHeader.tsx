import { type DeviceKey } from '@suite-common/suite-types';
import { VStack } from '@suite-native/atoms';

import { HomescreenAlerts } from '../HomescreenAlerts';
import { TransferButtons } from '../TransferButtons';
import { PortfolioAssetsTotalBalance } from './PortfolioAssetsTotalBalance';
import { PortfolioPromoBanners } from './PortfolioPromoBanners';

type PortfolioAssetsHeaderProps = {
    deviceKey: DeviceKey | undefined;
};

export const PortfolioAssetsHeader = ({ deviceKey }: PortfolioAssetsHeaderProps) => (
    <VStack spacing={0} testID="@home/portfolio-assets/header">
        <VStack spacing="sp8">
            <HomescreenAlerts deviceKey={deviceKey} />
            <PortfolioAssetsTotalBalance deviceKey={deviceKey} />
        </VStack>
        <TransferButtons deviceKey={deviceKey} />
        <PortfolioPromoBanners />
    </VStack>
);
