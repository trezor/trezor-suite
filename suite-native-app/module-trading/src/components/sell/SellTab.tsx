import { useSelector } from 'react-redux';

import { type DeviceRootState, selectIsPortfolioTrackerDevice } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { PortfolioTrackerInfo } from '@suite-native/trading-atoms';
import { selectIsTradingSellEnabled } from '@suite-native/trading-state';

import { SellTabContent } from './SellTabContent';
import { TradingTypeDisabled } from '../general/Error/TradingTypeDisabled';

type SellTabProps = {
    deviceKey: DeviceKey | undefined;
};

const SellTabEnabled = ({ deviceKey }: SellTabProps) => {
    const isPortfolioTrackerDevice = useSelector((state: DeviceRootState) =>
        selectIsPortfolioTrackerDevice(state, deviceKey),
    );

    if (isPortfolioTrackerDevice) {
        return <PortfolioTrackerInfo testID="@trading/sell/portfolio-tracker-info" />;
    }

    return <SellTabContent />;
};

export const SellTab = ({ deviceKey }: SellTabProps) => {
    const isSellEnabled = useSelector(selectIsTradingSellEnabled);

    if (!isSellEnabled) {
        return <TradingTypeDisabled tradingType="sell" />;
    }

    return <SellTabEnabled deviceKey={deviceKey} />;
};
