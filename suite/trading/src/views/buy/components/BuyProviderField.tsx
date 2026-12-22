import { useBuyFormQuote, useBuyProviderQuotes } from '@suite-common/trading';

import { BuyQuoteAmount } from './BuyQuoteAmount';
import { BuyQuoteShortfallNote } from './BuyQuoteShortfallNote';
import { ProviderSelect } from '../../../components/ProviderSelect/ProviderSelect';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { useBuyFormReceiveAddress } from '../hooks/useBuyFormReceiveAddress';

export const BuyProviderField = () => {
    const { quote, isLoading } = useBuyFormQuote();
    const providerQuotes = useBuyProviderQuotes();
    const { receiveAddress } = useBuyFormReceiveAddress();
    const { changeProvider } = useBuyFormActions();

    if (!quote || !receiveAddress) {
        return null;
    }

    const options = providerQuotes.map(providerQuote => ({
        name: providerQuote.provider.name,
        logoUrl: providerQuote.provider.logoUrl,
        value: providerQuote.provider.id,
        amount: <BuyQuoteAmount quote={providerQuote} />,
        note: <BuyQuoteShortfallNote quote={providerQuote} />,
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
