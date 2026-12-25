import { useSelector } from 'react-redux';

import { returnStableArrayIfEmpty } from '@trezor/redux-utils';

import { getBuyFormPaymentMethod, getBuyFormProviderQuotes } from './buyQuoteSelection';
import { useBuyQuotesQuery } from './useBuyQuotesQuery';
import { selectBuyFormChosenPaymentMethod } from '../../forms/buy/buyFormSelectors';

/**
 * The quotes the provider picker offers, one per provider of the payment method the form offers.
 */
export const useBuyProviderQuotes = () => {
    const chosenPaymentMethod = useSelector(selectBuyFormChosenPaymentMethod);
    const { data: offerQuotes } = useBuyQuotesQuery({
        select: quotes =>
            getBuyFormProviderQuotes(quotes, getBuyFormPaymentMethod(quotes, chosenPaymentMethod)),
    });

    return returnStableArrayIfEmpty(offerQuotes);
};
