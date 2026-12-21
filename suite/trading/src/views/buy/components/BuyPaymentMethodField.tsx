import { getBuyQuotesPerPaymentMethod, useBuyQuotesQuery } from '@suite-common/trading';

import { BuyQuoteAmount } from './BuyQuoteAmount';
import { BuyQuoteShortfallNote } from './BuyQuoteShortfallNote';
import {
    PaymentMethodSelect,
    type PaymentMethodSelectOption,
} from '../../../components/PaymentMethodSelect/PaymentMethodSelect';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { useBuyFormQuoteState } from '../hooks/useBuyFormQuoteState';

export const BuyPaymentMethodField = () => {
    const { quote, isLoading } = useBuyFormQuoteState();
    const { data: quotes = [] } = useBuyQuotesQuery({ select: getBuyQuotesPerPaymentMethod });
    const { changePaymentMethod } = useBuyFormActions();

    if (quotes.length === 0 || !quote) {
        return null;
    }

    const options = quotes.map((paymentMethodQuote): PaymentMethodSelectOption => ({
        value: paymentMethodQuote.paymentMethod.id,
        label: paymentMethodQuote.paymentMethod.name,
        amount: <BuyQuoteAmount quote={paymentMethodQuote} />,
        note: <BuyQuoteShortfallNote quote={paymentMethodQuote} />,
    }));

    return (
        <PaymentMethodSelect
            value={quote.paymentMethod.id}
            onChange={changePaymentMethod}
            options={options}
            label="TR_TRADING_PAYMENT_METHOD"
            isLoading={isLoading}
        />
    );
};
