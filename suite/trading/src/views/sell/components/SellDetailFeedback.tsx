import { AfterTradeExperiment } from '../../../components/AfterTradeExperiment/AfterTradeExperiment';
import { useSellDetailTrade } from '../hooks/useSellDetailTrade';

export const SellDetailFeedback = () => {
    const { trade, tradeStatus, provider } = useSellDetailTrade();

    if (!trade) {
        return null;
    }

    return (
        <AfterTradeExperiment
            status={tradeStatus}
            type="sell"
            provider={provider?.name}
            id={trade.data.id}
            sendCurrency={trade.data.fiatCurrency}
            receiveCurrency={trade.data.cryptoCurrency}
            country={trade.data.country}
        />
    );
};
