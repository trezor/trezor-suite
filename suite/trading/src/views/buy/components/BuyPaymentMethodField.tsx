import { useBuyFormQuote, useBuyPaymentMethodQuotes } from '@suite-common/trading';

import { BuyQuoteAmount } from './BuyQuoteAmount';
import { BuyQuoteShortfallNote } from './BuyQuoteShortfallNote';
import {
    PaymentMethodSelect,
    type PaymentMethodSelectOption,
} from '../../../components/PaymentMethodSelect/PaymentMethodSelect';
import { useBuyFormActions } from '../hooks/useBuyFormActions';

export const BuyPaymentMethodField = () => {
    const { quote, isLoading } = useBuyFormQuote();
    const paymentMethodQuotes = useBuyPaymentMethodQuotes();
    const { changePaymentMethod } = useBuyFormActions();

    if (!quote) {
        return null;
    }

    const options = paymentMethodQuotes.map((paymentMethodQuote): PaymentMethodSelectOption => ({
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
