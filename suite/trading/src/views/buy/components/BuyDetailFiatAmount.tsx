import { DetailFiatRow } from '../../../components/Detail/DetailFiatRow';
import { useBuyDetailTrade } from '../hooks/useBuyDetailTrade';

export const BuyDetailFiatAmount = () => {
    const { trade } = useBuyDetailTrade();

    return (
        <DetailFiatRow
            label="TR_TRADING_YOU_PAY"
            fiatCurrency={trade?.data.fiatCurrency}
            amount={trade?.data.fiatStringAmount}
        />
    );
};
