import { useSelector } from 'react-redux';

import { type DeviceRootState } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { type DiscoveryRootState, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { BASE_CURRENCY_ZERO } from '@suite-common/wallet-utils';
import { Discreet, DiscreetTextTrigger } from '@suite-native/atoms';
import { type NativeDeviceRootState, selectDeviceTotalFiatBalance } from '@suite-native/device';
import { BaseCurrencyAmountHeaderFormatter, EmptyAmountSkeleton } from '@suite-native/formatters';

type PortfolioBalanceProps = {
    deviceKey: DeviceKey | undefined;
};

export const PortfolioBalance = ({ deviceKey }: PortfolioBalanceProps) => {
    const hasRunningDiscovery = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasRunningDiscovery(state, deviceKey),
    );
    const totalFiatBalance =
        useSelector((state: NativeDeviceRootState) =>
            selectDeviceTotalFiatBalance(state, deviceKey),
        ) ?? BASE_CURRENCY_ZERO;

    if (hasRunningDiscovery) {
        return <EmptyAmountSkeleton variant="headline-md" />;
    }

    return (
        <DiscreetTextTrigger testID="@home/portfolio-assets/total-balance">
            <Discreet textVariant="headline-md">
                <BaseCurrencyAmountHeaderFormatter value={totalFiatBalance} />
            </Discreet>
        </DiscreetTextTrigger>
    );
};
