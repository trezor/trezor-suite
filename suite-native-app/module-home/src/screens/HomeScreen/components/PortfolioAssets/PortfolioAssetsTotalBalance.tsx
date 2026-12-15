import { type DeviceKey } from '@suite-common/suite-types';
import { Text, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

import { PortfolioBalance } from './PortfolioBalance';

type PortfolioAssetsTotalBalanceProps = {
    deviceKey: DeviceKey | undefined;
};

export const PortfolioAssetsTotalBalance = ({ deviceKey }: PortfolioAssetsTotalBalanceProps) => (
    <VStack paddingTop="sp16" paddingBottom="sp24" spacing="sp8">
        <Text variant="body-xs" color="contentSecondary">
            <Translation id="moduleHome.totalBalance" />
        </Text>

        <PortfolioBalance deviceKey={deviceKey} />
    </VStack>
);
