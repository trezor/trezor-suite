import { useSelector } from 'react-redux';

import { BuyQuoteAmount } from './BuyQuoteAmount';
import { BuyQuoteShortfallNote } from './BuyQuoteShortfallNote';
import { ProviderSelect } from '../../../components/ProviderSelect/ProviderSelect';
import { useBuyProvider } from '../hooks/useBuyQuotes';
import { selectBuyFormReceiveAddress } from '../state/buyFormReceiveSelectors';

export const BuyProviderField = () => {
    const { value, options, isLoading, onChange } = useBuyProvider();
    const receiveAddress = useSelector(selectBuyFormReceiveAddress);

    if (!value || !receiveAddress || !options.length) {
        return null;
    }

    const providerOptions = options.map(offer => ({
        name: offer.provider.name,
        logoUrl: offer.provider.logoUrl,
        value: offer.provider.id,
        amount: <BuyQuoteAmount quote={offer} />,
        note: <BuyQuoteShortfallNote quote={offer} />,
    }));

    return (
        <ProviderSelect
            value={value}
            onChange={onChange}
            options={providerOptions}
            isLoading={isLoading}
        />
    );
};
