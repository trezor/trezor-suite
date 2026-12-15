import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { TradingTokenMetadataProvider } from '@suite-common/trading';
import { TradingExchangeAllowance } from '@trezor/suite';

export const TradingExchangeAllowancePage = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    return (
        <TradingTokenMetadataProvider>
            <TradingExchangeAllowance deviceKey={selectedDeviceKey} />
        </TradingTokenMetadataProvider>
    );
};
