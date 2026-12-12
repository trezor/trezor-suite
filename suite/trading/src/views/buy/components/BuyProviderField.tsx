import { useSelector } from 'react-redux';

import {
    type BuyFormSelectorState,
    selectBuyFormAmount,
    selectBuyFormIsFetchingQuotes,
    selectBuyFormOfferQuotes,
    selectBuyFormQuote,
    useProviderMetadataChangeEffect,
    useTradingProvidersByTradeType,
} from '@suite-common/trading';

import { BuyQuoteAmount } from './BuyQuoteAmount';
import { BuyQuoteShortfallNote } from './BuyQuoteShortfallNote';
import { mapProviderToProviderLabel } from '../../../components/ProviderLabel/providerLabelMapper';
import { ProviderSelect } from '../../../components/ProviderSelect/ProviderSelect';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { selectBuyFormReceiveAddress } from '../state/buyFormReceiveSelectors';

export const BuyProviderField = () => {
    const quote = useSelector(selectBuyFormQuote);
    const offerQuotes = useSelector(selectBuyFormOfferQuotes);
    const providers = useTradingProvidersByTradeType('buy');
    const isAmountEmpty = useSelector(
        (state: BuyFormSelectorState) => selectBuyFormAmount(state) === '',
    );
    const receiveAddress = useSelector(selectBuyFormReceiveAddress);
    const isFetchingQuotes = useSelector(selectBuyFormIsFetchingQuotes);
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
