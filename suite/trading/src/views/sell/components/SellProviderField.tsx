import {
    useProviderMetadataChangeEffect,
    useSellFormQuote,
    useSellProviderQuotes,
} from '@suite-common/trading';

import { SellQuoteAmount } from './SellQuoteAmount';
import { SellQuoteShortfallNote } from './SellQuoteShortfallNote';
import { ProviderSelect } from '../../../components/ProviderSelect/ProviderSelect';
import { useSellFormActions } from '../hooks/useSellFormActions';

export const SellProviderField = () => {
    const { quote, isLoading } = useSellFormQuote();
    const providerQuotes = useSellProviderQuotes();
    const { changeProvider } = useSellFormActions();

    useProviderMetadataChangeEffect('sell', quote?.provider.id);

    if (!quote) {
        return null;
    }

    const options = providerQuotes.map(providerQuote => ({
        name: providerQuote.provider.name,
        logoUrl: providerQuote.provider.logoUrl,
        value: providerQuote.provider.id,
        amount: <SellQuoteAmount quote={providerQuote} />,
        note: <SellQuoteShortfallNote quote={providerQuote} />,
    }));

    return (
        <ProviderSelect
            value={quote.provider.id}
            onChange={changeProvider}
            options={options}
            isLoading={isLoading}
        />
    );
};
