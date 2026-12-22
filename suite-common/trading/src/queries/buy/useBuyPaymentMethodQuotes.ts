import { returnStableArrayIfEmpty } from '@trezor/redux-utils';

import { getBuyQuotesPerPaymentMethod } from './buyQuoteSelection';
import { useBuyQuotesQuery } from './useBuyQuotesQuery';

/**
 * The quotes the payment method picker offers, one per payment method.
 */
export const useBuyPaymentMethodQuotes = () => {
    const { data: quotes } = useBuyQuotesQuery({ select: getBuyQuotesPerPaymentMethod });

    return returnStableArrayIfEmpty(quotes);
};
