import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { Context } from '@suite-common/message-system';
import { type DeviceKey } from '@suite-common/suite-types';
import { VStack } from '@suite-native/atoms';
import { DeviceManagerScreenHeader } from '@suite-native/device-manager';
import { ContextMessage } from '@suite-native/message-system';
import { Screen } from '@suite-native/navigation';

import { EarnPortfolioTrackerGuard } from '../../components/earn/EarnPortfolioTrackerGuard';
import { EarnPromoList } from '../../components/earn/EarnPromoList';
import { EarnScreenHeader } from '../../components/earn/EarnScreenHeader';

type EarnScreenContentProps = {
    deviceKey: DeviceKey | undefined;
};

const EarnScreenContent = ({ deviceKey }: EarnScreenContentProps) => (
    <Screen header={<DeviceManagerScreenHeader deviceKey={deviceKey} />}>
        <VStack spacing="sp24">
            <ContextMessage context={Context.getEarnDashboard('staking')} />
            <ContextMessage context={Context.getEarnDashboard('yield')} />

            <EarnScreenHeader deviceKey={deviceKey} />
            <EarnPromoList deviceKey={deviceKey} />
        </VStack>
    </Screen>
);

export const EarnScreen = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    return (
        <EarnPortfolioTrackerGuard deviceKey={selectedDeviceKey}>
            <EarnScreenContent deviceKey={selectedDeviceKey} />
        </EarnPortfolioTrackerGuard>
    );
};
