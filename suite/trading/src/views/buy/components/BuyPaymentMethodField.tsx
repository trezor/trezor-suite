import { selectTradingPaymentMethodsByType } from '@suite-common/trading';

import { PaymentMethodSelect } from '../../../components/PaymentMethodSelect/PaymentMethodSelect';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { useBuyFormSelector } from '../hooks/useBuyFormSelector';
import {
    selectBuyFormIsFetchingQuotes,
    selectBuyFormPaymentMethod,
} from '../state/buyFormSelectors';

export const BuyPaymentMethodField = () => {
    const paymentMethod = useBuyFormSelector(selectBuyFormPaymentMethod);
    const paymentMethods = useBuyFormSelector(state =>
        selectTradingPaymentMethodsByType(state, 'buy'),
    );
    const isFetchingQuotes = useBuyFormSelector(selectBuyFormIsFetchingQuotes);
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
