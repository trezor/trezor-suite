import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { TradingDetail, TradingSellDetailContent } from '@trezor/suite';

export const TradingSellDetailPage = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    return (
        <TradingDetail deviceKey={selectedDeviceKey} tradeType="sell">
            <TradingSellDetailContent />
        </TradingDetail>
    );
};
