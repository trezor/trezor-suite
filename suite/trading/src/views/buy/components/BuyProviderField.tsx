import { useSelector } from 'react-redux';

import {
    selectBuyFormIsFetchingQuotes,
    selectBuyFormOfferQuotes,
    selectSelectedBuyQuote,
    useBuyProviders,
    useProviderMetadataChangeEffect,
} from '@suite-common/trading';

import { BuyQuoteAmount } from './BuyQuoteAmount';
import { BuyQuoteShortfallNote } from './BuyQuoteShortfallNote';
import { mapProviderToProviderLabel } from '../../../components/ProviderLabel/providerLabelMapper';
import { ProviderSelect } from '../../../components/ProviderSelect/ProviderSelect';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { selectBuyFormReceiveAddress } from '../state/buyFormReceiveSelectors';

export const BuyProviderField = () => {
    const quote = useSelector(selectSelectedBuyQuote);
    const offerQuotes = useSelector(selectBuyFormOfferQuotes);
    const providers = useBuyProviders();
    const receiveAddress = useSelector(selectBuyFormReceiveAddress);
    const isFetchingQuotes = useSelector(selectBuyFormIsFetchingQuotes);
    const { changeProvider } = useBuyFormActions();

    useProviderMetadataChangeEffect('buy', quote?.exchange);

    if (!quote || !receiveAddress) {
        return null;
    }

    const options = offerQuotes.map(offerQuote => ({
        ...mapProviderToProviderLabel(providers, offerQuote.exchange),
        value: offerQuote.exchange ?? '',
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
            value={quote.exchange ?? ''}
            onChange={handleProviderChange}
            options={options}
            isLoading={isFetchingQuotes}
        />
    );
};
