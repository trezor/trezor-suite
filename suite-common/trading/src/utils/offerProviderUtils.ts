type OfferQuote = { exchange?: string };

export const getOfferedProvider = (quotes: OfferQuote[], provider: string | undefined) =>
    quotes.some(quote => quote.exchange === provider) ? provider : undefined;
