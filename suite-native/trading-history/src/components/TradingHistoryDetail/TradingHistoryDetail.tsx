import { useSelector } from 'react-redux';

import { type DeviceKey } from '@suite-common/suite-types';
import { type TradingRootState, selectTradingTradeByOrderId } from '@suite-common/trading';
import { AnimatedVStack, VStack } from '@suite-native/atoms';
import { getTradeOperationData } from '@suite-native/trading-quote-utils';
import { selectTradingResidenceCountry } from '@suite-native/trading-state';

import { TradingHistoryDetailStatusStepper } from './TradeStatusStepper/TradingHistoryDetailStatusStepper';
import { TradingHistoryDetailAfterTradeExperiment } from './TradingHistoryDetailAfterTradeExperiment';
import { TradingHistoryDetailBuyPaymentBanner } from './TradingHistoryDetailBuyPaymentBanner';
import { TradingHistoryDetailInfo } from './TradingHistoryDetailInfo';
import { TradingHistoryDetailStatusAction } from './TradingHistoryDetailStatusAction';
import { TradingHistoryDetailSupportBanner } from './TradingHistoryDetailSupportBanner';
import { tradingHistoryDetailLayoutTransition } from '../../utils/tradingHistoryDetailAnimations';

type TradingHistoryDetailProps = {
    deviceKey: DeviceKey | undefined;
    orderId: string;
};

export const TradingHistoryDetail = ({ deviceKey, orderId }: TradingHistoryDetailProps) => {
    const trade = useSelector((state: TradingRootState) =>
        selectTradingTradeByOrderId(state, orderId),
    );
    const countryOfResidence = useSelector(selectTradingResidenceCountry);

    if (!trade) {
        return null;
    }

    const { fromCurrency, toCurrency } = getTradeOperationData(trade.data);

    return (
        <VStack spacing="sp16">
            <TradingHistoryDetailStatusAction
                providerName={trade.data.exchange}
                tradeType={trade.tradeType}
                status={trade.data.status}
            />
            <AnimatedVStack spacing="sp16" layout={tradingHistoryDetailLayoutTransition}>
                <TradingHistoryDetailStatusStepper trade={trade} />
                {trade.tradeType === 'buy' && (
                    <TradingHistoryDetailBuyPaymentBanner trade={trade} />
                )}

                <TradingHistoryDetailAfterTradeExperiment
                    deviceKey={deviceKey}
                    type={trade.tradeType}
                    status={trade.data.status}
                    provider={trade.data.exchange}
                    id={trade.data.id}
                    sendCurrency={fromCurrency}
                    receiveCurrency={toCurrency}
                    country={countryOfResidence}
                />
                <TradingHistoryDetailInfo deviceKey={deviceKey} orderId={orderId} />
                <TradingHistoryDetailSupportBanner
                    providerName={trade.data.exchange}
                    tradeType={trade.tradeType}
                />
            </AnimatedVStack>
        </VStack>
    );
};
