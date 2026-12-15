import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { TradingDetail, TradingExchangeDetailContent } from '@trezor/suite';

export const TradingExchangeDetailPage = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    return (
        <TradingDetail deviceKey={selectedDeviceKey} tradeType="exchange">
            <TradingExchangeDetailContent />
        </TradingDetail>
    );
};
