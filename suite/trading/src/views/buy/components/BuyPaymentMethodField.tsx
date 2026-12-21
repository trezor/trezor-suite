import { BuyQuoteAmount } from './BuyQuoteAmount';
import { BuyQuoteShortfallNote } from './BuyQuoteShortfallNote';
import {
    PaymentMethodSelect,
    type PaymentMethodSelectOption,
} from '../../../components/PaymentMethodSelect/PaymentMethodSelect';
import { useBuyPaymentMethod } from '../hooks/useBuyQuotes';

export const BuyPaymentMethodField = () => {
    const { value, options, isLoading, onChange } = useBuyPaymentMethod();

    if (!value || !options.length) {
        return null;
    }

    const paymentMethodOptions = options.map((quote): PaymentMethodSelectOption => ({
        value: quote.paymentMethod.id,
        label: quote.paymentMethod.name,
        amount: <BuyQuoteAmount quote={quote} />,
        note: <BuyQuoteShortfallNote quote={quote} />,
    }));

    return (
        <PaymentMethodSelect
            value={value}
            onChange={onChange}
            options={paymentMethodOptions}
            label="TR_TRADING_PAYMENT_METHOD"
            isLoading={isLoading}
        />
    );
};
