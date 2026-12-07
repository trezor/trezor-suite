import { VStack } from '@suite-native/atoms';

import { HomescreenAlerts } from '../HomescreenAlerts';
import { PortfolioActionButtons } from './PortfolioActionButtons';
import { PortfolioAssetsTotalBalance } from './PortfolioAssetsTotalBalance';
import { PortfolioPromoBanners } from './PortfolioPromoBanners';

export const PortfolioAssetsHeader = () => (
    <VStack spacing={0} testID="@home/portfolio-assets/header">
        <VStack spacing="sp8">
            <HomescreenAlerts />
            <PortfolioAssetsTotalBalance />
        </VStack>
        <PortfolioActionButtons />
        <PortfolioPromoBanners />
    </VStack>
);
