import { type DeviceKey } from '@suite-common/suite-types';
import { Text } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

import { StakingPromoList } from '../staking/StakingPromoList';
import { YieldPromoList } from '../yield/YieldPromoList';

type EarnPromoListProps = {
    deviceKey: DeviceKey | undefined;
};

export const EarnPromoList = ({ deviceKey }: EarnPromoListProps) => (
    <>
        <Text variant="headline-sm">
            <Translation id="earn.earnScreen.otherOpportunities" />
        </Text>

        <StakingPromoList deviceKey={deviceKey} />
        <YieldPromoList deviceKey={deviceKey} />
    </>
);
