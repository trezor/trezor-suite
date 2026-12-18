import { useSelector } from 'react-redux';

import {
    selectBuyFormIsFetchingQuotes,
    selectBuyFormOfferQuotes,
    selectSelectedBuyQuote,
    useBuyProviders,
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

    if (!quote || !receiveAddress) {
        return null;
    }

    const options = offerQuotes.map(offerQuote => {
        const providerId = offerQuote.exchange;
        const provider = providerId ? providers?.[providerId] : undefined;

        return {
            ...mapProviderToProviderLabel(provider, providerId),
            value: providerId ?? '',
            amount: <BuyQuoteAmount quote={offerQuote} />,
            note: <BuyQuoteShortfallNote quote={offerQuote} />,
        };
    });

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
