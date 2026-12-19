import { AfterTradeExperiment } from '../../../components/AfterTradeExperiment/AfterTradeExperiment';
import { useBuyDetailTrade } from '../hooks/useBuyDetailTrade';

export const BuyDetailFeedback = () => {
    const { trade, provider } = useBuyDetailTrade();

    if (!trade) {
        return null;
    }

    return (
        <AfterTradeExperiment
            status={trade.data.status}
            type="buy"
            provider={provider?.name}
            id={trade.data.id}
            sendCurrency={trade.data.fiatCurrency}
            receiveCurrency={trade.data.receiveCurrency}
            country={trade.data.country}
        />
    );
};
