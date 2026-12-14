import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectIsPortfolioTrackerDevice,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { PortfolioTrackerInfo } from '@suite-native/trading-atoms';
import { selectIsTradingSellEnabled } from '@suite-native/trading-state';

import { SellTabContent } from './SellTabContent';
import { TradingTypeDisabled } from '../general/Error/TradingTypeDisabled';

const SellTabEnabled = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const isPortfolioTrackerDevice = useSelector((state: DeviceRootState) =>
        selectIsPortfolioTrackerDevice(state, selectedDeviceKey),
    );

    if (isPortfolioTrackerDevice) {
        return <PortfolioTrackerInfo testID="@trading/sell/portfolio-tracker-info" />;
    }

    return <SellTabContent />;
};

export const SellTab = () => {
    const isSellEnabled = useSelector(selectIsTradingSellEnabled);

    if (!isSellEnabled) {
        return <TradingTypeDisabled tradingType="sell" />;
    }

    return <SellTabEnabled />;
};
