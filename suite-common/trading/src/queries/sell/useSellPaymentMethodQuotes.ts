import { returnStableArrayIfEmpty } from '@trezor/redux-utils';

import { getSellQuotesPerPaymentMethod } from './sellQuoteSelection';
import { useSellQuotesQuery } from './useSellQuotesQuery';

export const useSellPaymentMethodQuotes = () => {
    const { data: quotes } = useSellQuotesQuery({ select: getSellQuotesPerPaymentMethod });

    return returnStableArrayIfEmpty(quotes);
};
