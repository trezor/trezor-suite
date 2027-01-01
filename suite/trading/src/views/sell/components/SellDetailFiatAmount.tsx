import { DetailFiatRow } from '../../../components/Detail/DetailFiatRow';
import { useSellDetailTrade } from '../hooks/useSellDetailTrade';

export const SellDetailFiatAmount = () => {
    const { trade } = useSellDetailTrade();

    return (
        <DetailFiatRow
            label="TR_TRADING_YOU_GET"
            fiatCurrency={trade?.data.fiatCurrency}
            amount={trade?.data.fiatStringAmount}
        />
    );
};
