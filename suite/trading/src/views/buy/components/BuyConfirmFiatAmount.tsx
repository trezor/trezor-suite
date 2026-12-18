import { useSelector } from 'react-redux';

import { selectSelectedBuyQuote } from '@suite-common/trading';

import { FiatAmountInfoItem } from '../../../components/FiatAmountInfoItem/FiatAmountInfoItem';

export const BuyConfirmFiatAmount = () => {
    const quote = useSelector(selectSelectedBuyQuote);

    if (!quote) {
        return null;
    }

    return (
        <FiatAmountInfoItem
            label="TR_TRADING_YOU_PAY"
            amount={quote.fiatStringAmount}
            fiatCurrency={quote.fiatCurrency}
        />
    );
};
