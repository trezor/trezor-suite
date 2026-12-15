import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    TradingTokenMetadataProvider,
    selectTradingBuySelectedQuote,
    selectTradingProviderByNameAndTradeType,
} from '@suite-common/trading';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Column } from '@trezor/components';
import {
    DiscoveryWarning,
    TradingFooter,
    TradingOfferBuy,
    useSelector,
    useTradingBuyConfirm,
    useTradingPageHeader,
} from '@trezor/suite';

export const TradingBuyConfirmPage = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { confirmTrade, isConfirmDisabled } = useTradingBuyConfirm();
    const selectedQuote = useSelector(selectTradingBuySelectedQuote);
    const provider = useSelector(state =>
        selectTradingProviderByNameAndTradeType(state, selectedQuote?.exchange, 'buy'),
    );
    const isDiscoveryRunning = useSelector(state =>
        selectHasRunningDiscovery(state, selectedDeviceKey),
    );
    useTradingPageHeader();

    if (!selectedQuote) {
        return null;
    }

    return (
        <TradingTokenMetadataProvider>
            {isDiscoveryRunning && (
                <Column margin={{ bottom: 16 }}>
                    <DiscoveryWarning />
                </Column>
            )}
            <TradingOfferBuy
                selectedQuote={selectedQuote}
                confirmTrade={confirmTrade}
                isConfirmDisabled={isConfirmDisabled}
            />
            <TradingFooter provider={provider} />
        </TradingTokenMetadataProvider>
    );
};
