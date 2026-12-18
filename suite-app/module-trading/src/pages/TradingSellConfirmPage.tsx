import { useSelector } from 'react-redux';

import {
    TradingTokenMetadataProvider,
    selectTradingSellSelectedQuote,
    useTradingProviderByNameAndTradeType,
} from '@suite-common/trading';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Column } from '@trezor/components';
import {
    DiscoveryWarning,
    TradingFooter,
    TradingOfferSell,
    useTradingPageHeader,
    useTradingSellConfirm,
} from '@trezor/suite';

export const TradingSellConfirmPage = () => {
    const { requestTrade, isRequestDisabled } = useTradingSellConfirm();
    const selectedQuote = useSelector(selectTradingSellSelectedQuote);
    const provider = useTradingProviderByNameAndTradeType(selectedQuote?.exchange, 'sell');
    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);
    useTradingPageHeader();

    return (
        <TradingTokenMetadataProvider>
            {isDiscoveryRunning && (
                <Column margin={{ bottom: 16 }}>
                    <DiscoveryWarning />
                </Column>
            )}
            <TradingOfferSell requestTrade={requestTrade} isRequestDisabled={isRequestDisabled} />
            <TradingFooter provider={provider} />
        </TradingTokenMetadataProvider>
    );
};
