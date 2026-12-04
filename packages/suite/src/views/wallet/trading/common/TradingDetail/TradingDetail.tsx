import { type ReactNode } from 'react';

import { type TradingType, useTradingProviderByNameAndTradeType } from '@suite-common/trading';

import { TradingDetailContext, useTradingDetail } from '#src/hooks/wallet/trading/useTradingDetail';
import { TradingContainer } from '#src/views/wallet/trading/common/TradingContainer';

type TradingDetailProps<T extends TradingType> = {
    tradeType: T;
    children: ReactNode;
};

export const TradingDetail = <T extends TradingType>({
    tradeType,
    children,
}: TradingDetailProps<T>) => {
    const tradingDetailContext = useTradingDetail({ tradeType });

    const provider = useTradingProviderByNameAndTradeType(
        tradingDetailContext.trade?.data.exchange,
        tradeType,
    );

    return (
        <TradingDetailContext.Provider value={tradingDetailContext}>
            <TradingContainer provider={provider}>{children}</TradingContainer>
        </TradingDetailContext.Provider>
    );
};
