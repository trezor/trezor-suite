import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import {
    type BuyQuote,
    getBuyFormOfferQuotes,
    getBuyFormPaymentMethod,
    selectBuyFormChosenPaymentMethod,
    useBuyQuotesQuery,
} from '@suite-common/trading';

import { BuyQuoteAmount } from './BuyQuoteAmount';
import { BuyQuoteShortfallNote } from './BuyQuoteShortfallNote';
import { ProviderSelect } from '../../../components/ProviderSelect/ProviderSelect';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { useBuyFormQuoteState } from '../hooks/useBuyFormQuoteState';

export const BuyProviderField = () => {
    const { quote, isLoading, receiveAddress } = useBuyFormQuoteState();
    const chosenPaymentMethod = useSelector(selectBuyFormChosenPaymentMethod);
    const { data: offerQuotes = [] } = useBuyQuotesQuery({
        select: useCallback(
            (quotes: BuyQuote[]) =>
                getBuyFormOfferQuotes(quotes, getBuyFormPaymentMethod(quotes, chosenPaymentMethod)),
            [chosenPaymentMethod],
        ),
    });
    const { changeProvider } = useBuyFormActions();

    if (!quote || !receiveAddress) {
        return null;
    }

    const options = offerQuotes.map(offerQuote => ({
        name: offerQuote.provider.name,
        logoUrl: offerQuote.provider.logoUrl,
        value: offerQuote.provider.id,
        amount: <BuyQuoteAmount quote={offerQuote} />,
        note: <BuyQuoteShortfallNote quote={offerQuote} />,
    }));

    const handleProviderChange = (provider: string) => {
        if (provider) {
            changeProvider(provider);
        }
    };

    return (
        <ProviderSelect
            value={quote.provider.id}
            onChange={handleProviderChange}
            options={options}
            isLoading={isLoading}
        />
    );
};
