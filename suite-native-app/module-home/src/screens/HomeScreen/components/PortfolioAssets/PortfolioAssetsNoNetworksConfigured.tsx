import { type DeviceKey } from '@suite-common/suite-types';
import { VStack } from '@suite-native/atoms';

import { NoNetworksConfigured } from '../NoNetworksConfigured';
import { PortfolioAssetsTotalBalance } from './PortfolioAssetsTotalBalance';

type PortfolioAssetsNoNetworksConfiguredProps = {
    deviceKey: DeviceKey | undefined;
};

export const PortfolioAssetsNoNetworksConfigured = ({
    deviceKey,
}: PortfolioAssetsNoNetworksConfiguredProps) => (
    <VStack flex={1} spacing={0}>
        <PortfolioAssetsTotalBalance deviceKey={deviceKey} />
        <NoNetworksConfigured deviceKey={deviceKey} />
    </VStack>
);
