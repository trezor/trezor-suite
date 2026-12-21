import { type BuyTrade } from 'invity-api';

export const getBuyOffersByProvider = (quotes: BuyTrade[]): BuyTrade[] => {
    const providers = new Set<string | undefined>();

    return quotes.filter(quote => {
        if (providers.has(quote.exchange)) {
            return false;
        }

        providers.add(quote.exchange);

        return true;
    });
};
