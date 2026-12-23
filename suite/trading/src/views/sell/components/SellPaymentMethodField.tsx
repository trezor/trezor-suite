import { useSellFormQuote, useSellPaymentMethodQuotes } from '@suite-common/trading';

import { SellQuoteAmount } from './SellQuoteAmount';
import { SellQuoteShortfallNote } from './SellQuoteShortfallNote';
import { PaymentMethodSelect } from '../../../components/PaymentMethodSelect/PaymentMethodSelect';
import { useSellFormActions } from '../hooks/useSellFormActions';

export const SellPaymentMethodField = () => {
    const { quote, isLoading } = useSellFormQuote();
    const paymentMethodQuotes = useSellPaymentMethodQuotes();
    const { changePaymentMethod } = useSellFormActions();

    if (!quote) {
        return null;
    }

    const options = paymentMethodQuotes.map(paymentMethodQuote => ({
        value: paymentMethodQuote.paymentMethod.id,
        label: paymentMethodQuote.paymentMethod.name,
        amount: <SellQuoteAmount quote={paymentMethodQuote} />,
        note: <SellQuoteShortfallNote quote={paymentMethodQuote} />,
    }));

    return (
        <PaymentMethodSelect
            value={quote.paymentMethod.id}
            onChange={changePaymentMethod}
            options={options}
            label="TR_TRADING_RECEIVE_METHOD"
            isLoading={isLoading}
        />
    );
};
