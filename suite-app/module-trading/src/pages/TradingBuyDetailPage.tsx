import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { TradingBuyDetailContent, TradingDetail } from '@trezor/suite';

export const TradingBuyDetailPage = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    return (
        <TradingDetail deviceKey={selectedDeviceKey} tradeType="buy">
            <TradingBuyDetailContent />
        </TradingDetail>
    );
};
