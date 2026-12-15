import { useSelector } from 'react-redux';

import { type DeviceRootState, selectSelectedDeviceKey } from '@suite-common/device';
import {
    type TradingRootState,
    TradingTokenMetadataProvider,
    selectTradingProviderByNameAndTradeType,
    selectTradingSellSelectedQuote,
} from '@suite-common/trading';
import { type DiscoveryRootState, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Column } from '@trezor/components';
import {
    DiscoveryWarning,
    TradingFooter,
    TradingOfferSell,
    useTradingPageHeader,
    useTradingSellConfirm,
} from '@trezor/suite';

export const TradingSellConfirmPage = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { requestTrade, isRequestDisabled } = useTradingSellConfirm();
    const selectedQuote = useSelector(selectTradingSellSelectedQuote);
    const provider = useSelector((state: TradingRootState) =>
        selectTradingProviderByNameAndTradeType(state, selectedQuote?.exchange, 'sell'),
    );
    const isDiscoveryRunning = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasRunningDiscovery(state, selectedDeviceKey),
    );
    useTradingPageHeader();

    return (
        <TradingTokenMetadataProvider>
            {isDiscoveryRunning && (
                <Column margin={{ bottom: 16 }}>
                    <DiscoveryWarning />
                </Column>
            )}
            <TradingOfferSell
                deviceKey={selectedDeviceKey}
                requestTrade={requestTrade}
                isRequestDisabled={isRequestDisabled}
            />
            <TradingFooter provider={provider} />
        </TradingTokenMetadataProvider>
    );
};
