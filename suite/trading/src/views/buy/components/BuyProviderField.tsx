import {
    selectBuyFormAmount,
    selectBuyFormIsFetchingQuotes,
    selectBuyFormOfferQuotes,
    selectBuyFormQuote,
    selectTradingBuyProviders,
    useProviderMetadataChangeEffect,
} from '@suite-common/trading';

import { BuyQuoteAmount } from './BuyQuoteAmount';
import { BuyQuoteShortfallNote } from './BuyQuoteShortfallNote';
import { mapProviderToProviderLabel } from '../../../components/ProviderLabel/providerLabelMapper';
import { ProviderSelect } from '../../../components/ProviderSelect/ProviderSelect';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { useBuyFormSelector } from '../hooks/useBuyFormSelector';
import { selectBuyFormReceiveAddress } from '../state/buyFormReceiveSelectors';

export const BuyProviderField = () => {
    const quote = useBuyFormSelector(selectBuyFormQuote);
    const offerQuotes = useBuyFormSelector(selectBuyFormOfferQuotes);
    const providers = useBuyFormSelector(selectTradingBuyProviders);
    const isAmountEmpty = useBuyFormSelector(state => selectBuyFormAmount(state) === '');
    const receiveAddress = useBuyFormSelector(selectBuyFormReceiveAddress);
    const isFetchingQuotes = useBuyFormSelector(selectBuyFormIsFetchingQuotes);
    const { changeProvider } = useBuyFormActions();

    useProviderMetadataChangeEffect('buy', !quote || isAmountEmpty ? undefined : quote.exchange);

    if (!quote || isAmountEmpty || !receiveAddress) {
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
