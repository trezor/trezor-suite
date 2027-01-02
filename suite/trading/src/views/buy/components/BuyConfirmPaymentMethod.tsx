import { useSelector } from 'react-redux';

import { selectSubmittedBuyQuote } from '@suite-common/trading';

import { PaymentMethodType } from '../../../components/PaymentMethod/PaymentMethodType';
import { PaymentMethodInfoItem } from '../../../components/PaymentMethodInfoItem/PaymentMethodInfoItem';

export const BuyConfirmPaymentMethod = () => {
    const quote = useSelector(selectSubmittedBuyQuote);

    if (!quote) {
        return null;
    }

    return (
        <PaymentMethodInfoItem label="TR_TRADING_PAYMENT_METHOD">
            <PaymentMethodType
                method={quote.paymentMethod.id}
                methodName={quote.paymentMethod.name}
            />
        </PaymentMethodInfoItem>
    );
};
