import { VStack } from '@suite-native/atoms';

import { NoNetworksConfigured } from '../NoNetworksConfigured';
import { PortfolioAssetsTotalBalance } from './PortfolioAssetsTotalBalance';

export const PortfolioAssetsNoNetworksConfigured = () => (
    <VStack flex={1} spacing={0}>
        <PortfolioAssetsTotalBalance />
        <NoNetworksConfigured />
    </VStack>
);
