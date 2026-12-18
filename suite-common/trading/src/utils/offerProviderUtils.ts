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

export const getPreferredBuyQuote = (
    offers: BuyTrade[],
    provider: string | undefined,
): BuyTrade | undefined => {
    if (provider === undefined) {
        return offers[0];
    }

    return offers.find(offer => offer.exchange === provider) ?? offers[0];
};
