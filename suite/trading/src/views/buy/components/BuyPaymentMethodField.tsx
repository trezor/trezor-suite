import { useSelector } from 'react-redux';

import {
    type BuyFormSelectorState,
    selectBuyFormIsFetchingQuotes,
    selectBuyFormPaymentMethod,
    selectTradingPaymentMethodsByType,
} from '@suite-common/trading';

import { PaymentMethodSelect } from '../../../components/PaymentMethodSelect/PaymentMethodSelect';
import { useBuyFormActions } from '../hooks/useBuyFormActions';

export const BuyPaymentMethodField = () => {
    const paymentMethod = useSelector(selectBuyFormPaymentMethod);
    const paymentMethods = useSelector((state: BuyFormSelectorState) =>
        selectTradingPaymentMethodsByType(state, 'buy'),
    );
    const isFetchingQuotes = useSelector(selectBuyFormIsFetchingQuotes);
    const { changePaymentMethod } = useBuyFormActions();

    if (!paymentMethods || paymentMethods.length === 0) {
        return null;
    }

    return (
        <PaymentMethodSelect
            value={paymentMethod ?? ''}
            onChange={changePaymentMethod}
            options={paymentMethods}
            label="TR_TRADING_PAYMENT_METHOD"
            isLoading={isFetchingQuotes}
        />
    );
};
