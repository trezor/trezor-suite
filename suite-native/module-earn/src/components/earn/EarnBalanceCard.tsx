import { type DeviceKey } from '@suite-common/suite-types';
import { Card, VStack } from '@suite-native/atoms';

import { EarnBalance } from './EarnBalance';
import { EarnBalanceBreakdown } from './EarnBalanceBreakdown';
import { EarnBalanceIncompleteFiatBanner } from './EarnBalanceIncompleteFiatBanner';

type EarnBalanceCardProps = {
    deviceKey: DeviceKey | undefined;
};

export const EarnBalanceCard = ({ deviceKey }: EarnBalanceCardProps) => (
    <Card borderColor="borderNeutral" testID="@earn/balance-card">
        <VStack spacing="sp24">
            <EarnBalance deviceKey={deviceKey} />
            <EarnBalanceBreakdown deviceKey={deviceKey} />
            <EarnBalanceIncompleteFiatBanner deviceKey={deviceKey} />
        </VStack>
    </Card>
);
