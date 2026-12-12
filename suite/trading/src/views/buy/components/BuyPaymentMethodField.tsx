import {
    selectBuyFormIsFetchingQuotes,
    selectBuyFormPaymentMethod,
    selectTradingBuyQuotesPerPaymentMethod,
} from '@suite-common/trading';

import { BuyQuoteAmount } from './BuyQuoteAmount';
import { BuyQuoteShortfallNote } from './BuyQuoteShortfallNote';
import {
    PaymentMethodSelect,
    type PaymentMethodSelectOption,
} from '../../../components/PaymentMethodSelect/PaymentMethodSelect';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { useBuyFormSelector } from '../hooks/useBuyFormSelector';

export const BuyPaymentMethodField = () => {
    const paymentMethod = useBuyFormSelector(selectBuyFormPaymentMethod);
    const quotes = useBuyFormSelector(selectTradingBuyQuotesPerPaymentMethod);
    const isFetchingQuotes = useBuyFormSelector(selectBuyFormIsFetchingQuotes);
    const { changePaymentMethod } = useBuyFormActions();

    if (quotes.length === 0 || !paymentMethod) {
        return null;
    }

    const options = quotes.map((quote): PaymentMethodSelectOption => ({
        value: quote.paymentMethod,
        label: quote.paymentMethodName,
        amount: <BuyQuoteAmount quote={quote} />,
        note: <BuyQuoteShortfallNote quote={quote} />,
    }));

    return (
        <PaymentMethodSelect
            value={paymentMethod}
            onChange={changePaymentMethod}
            options={options}
            label="TR_TRADING_PAYMENT_METHOD"
            isLoading={isFetchingQuotes}
        />
    );
};
