import {
    TradingTokenMetadataProvider,
    selectSubmittedBuySelection,
    useTradingProviderByNameAndTradeType,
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
    const { confirmTrade, isConfirmDisabled } = useTradingBuyConfirm();
    const selectedQuote = useSelector(selectSubmittedBuySelection)?.quote;
    const provider = useTradingProviderByNameAndTradeType(selectedQuote?.exchange, 'buy');
    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);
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
