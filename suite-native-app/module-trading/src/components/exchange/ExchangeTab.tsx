import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectHasBitcoinOnlyFirmware,
    selectIsPortfolioTrackerDevice,
} from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { BtcOnlyFirmwareInfo, PortfolioTrackerInfo } from '@suite-native/trading-atoms';
import { selectIsTradingExchangeEnabled } from '@suite-native/trading-state';

import { ExchangeTabContent } from './ExchangeTabContent';
import { TradingTypeDisabled } from '../general/Error/TradingTypeDisabled';

type ExchangeTabProps = {
    deviceKey: DeviceKey | undefined;
};

const ExchangeTabEnabled = ({ deviceKey }: ExchangeTabProps) => {
    const hasBitcoinOnlyFirmware = useSelector((state: DeviceRootState) =>
        selectHasBitcoinOnlyFirmware(state, deviceKey),
    );
    const isPortfolioTrackerDevice = useSelector((state: DeviceRootState) =>
        selectIsPortfolioTrackerDevice(state, deviceKey),
    );

    if (isPortfolioTrackerDevice) {
        return <PortfolioTrackerInfo testID="@trading/exchange/portfolio-tracker-info" />;
    }

    if (hasBitcoinOnlyFirmware) {
        return <BtcOnlyFirmwareInfo />;
    }

    return <ExchangeTabContent />;
};

export const ExchangeTab = ({ deviceKey }: ExchangeTabProps) => {
    const isExchangeEnabled = useSelector(selectIsTradingExchangeEnabled);

    if (!isExchangeEnabled) {
        return <TradingTypeDisabled tradingType="exchange" />;
    }

    return <ExchangeTabEnabled deviceKey={deviceKey} />;
};
