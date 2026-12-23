import { useSelector } from 'react-redux';

import { returnStableArrayIfEmpty } from '@trezor/redux-utils';

import { getSellFormPaymentMethod, getSellFormProviderQuotes } from './sellQuoteSelection';
import { useSellQuotesQuery } from './useSellQuotesQuery';
import { selectSellFormChosenPaymentMethod } from '../../forms/sell/sellFormSelectors';

export const useSellProviderQuotes = () => {
    const chosenPaymentMethod = useSelector(selectSellFormChosenPaymentMethod);
    const { data: offerQuotes } = useSellQuotesQuery({
        select: quotes =>
            getSellFormProviderQuotes(
                quotes,
                getSellFormPaymentMethod(quotes, chosenPaymentMethod),
            ),
    });

    return returnStableArrayIfEmpty(offerQuotes);
};
