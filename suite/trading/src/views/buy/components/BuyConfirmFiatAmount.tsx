import { useSelector } from 'react-redux';

import { selectSubmittedBuyQuote } from '@suite-common/trading';

import { FiatAmountInfoItem } from '../../../components/FiatAmountInfoItem/FiatAmountInfoItem';

export const BuyConfirmFiatAmount = () => {
    const quote = useSelector(selectSubmittedBuyQuote);

    if (!quote) {
        return null;
    }

    return (
        <FiatAmountInfoItem
            label="TR_TRADING_YOU_PAY"
            amount={quote.fiatAmount}
            fiatCurrency={quote.fiatCurrency}
        />
    );
};
