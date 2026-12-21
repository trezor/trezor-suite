import { useSelector } from 'react-redux';

import {
    type BuyQuote,
    type BuyQuotePaymentMethod,
    type BuyQuoteProvider,
    buyFormActions,
    getBuyFormOfferQuotes,
    getBuyQuotesPerPaymentMethod,
    selectSelectedBuyPaymentMethodId,
    selectSelectedBuyProviderId,
    useBuyQuotesData,
} from '@suite-common/trading';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { selectBuyQuotesParams } from '../state/buyFormReceiveSelectors';

export const useBuyQuotes = () => useBuyQuotesData(selectBuyQuotesParams);

const EMPTY_OPTIONS: BuyQuote[] = [];

export const useBuyPaymentMethod = () => {
    const value = useSelector(selectSelectedBuyPaymentMethodId);
    const { data, isLoading } = useBuyQuotes();
    const { dispatch } = useServices(injectDispatch);
    const options = data ? getBuyQuotesPerPaymentMethod(data.quotes) : EMPTY_OPTIONS;

    const onChange = (method: BuyQuotePaymentMethod['id']) => {
        if (isLoading) {
            return;
        }

        // Preview the best rate, but select the first provider offer for the method.
        const offer = data?.quotes.find(quote => quote.paymentMethod.id === method);
        if (offer) {
            dispatch(buyFormActions.paymentMethodChanged(offer));
        }
    };

    return { value, options, isLoading, onChange };
};

export const useBuyProvider = () => {
    const value = useSelector(selectSelectedBuyProviderId);
    const paymentMethod = useSelector(selectSelectedBuyPaymentMethodId);
    const { dispatch } = useServices(injectDispatch);
    const { data, isLoading } = useBuyQuotes();
    const options = data ? getBuyFormOfferQuotes(data.quotes, paymentMethod) : EMPTY_OPTIONS;

    const onChange = (providerId: BuyQuoteProvider['id']) => {
        if (isLoading) {
            return;
        }

        const offer = options.find(quote => quote.provider.id === providerId);
        if (offer) {
            dispatch(buyFormActions.providerChanged(offer));
        }
    };

    return { value, options, isLoading, onChange };
};
