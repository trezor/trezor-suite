import { type ReactNode } from 'react';

import { type DeviceKey } from '@suite-common/suite-types';
import { type TradingType, selectTradingProviderByNameAndTradeType } from '@suite-common/trading';

import { useSelector } from '#src/hooks/suite/useSelector';
import { TradingDetailContext, useTradingDetail } from '#src/hooks/wallet/trading/useTradingDetail';
import { TradingContainer } from '#src/views/wallet/trading/common/TradingContainer';

type TradingDetailProps<T extends TradingType> = {
    deviceKey: DeviceKey | undefined;
    tradeType: T;
    children: ReactNode;
};

export const TradingDetail = <T extends TradingType>({
    deviceKey,
    tradeType,
    children,
}: TradingDetailProps<T>) => {
    const tradingDetailContext = useTradingDetail({ tradeType, deviceKey });

    const provider = useSelector(reduxState =>
        selectTradingProviderByNameAndTradeType(
            reduxState,
            tradingDetailContext.trade?.data.exchange,
            tradeType,
        ),
    );

    return (
        <TradingDetailContext.Provider value={tradingDetailContext}>
            <TradingContainer provider={provider}>{children}</TradingContainer>
        </TradingDetailContext.Provider>
    );
};
