import { type SellQuote } from './sellQuote';
import { type TradingPaymentMethodProps } from '../../types';

export type SellFormQuoteChoice = {
    paymentMethod: TradingPaymentMethodProps | undefined;
    provider: string | undefined;
};

export const getSellQuotesPerPaymentMethod = (quotes: SellQuote[]): SellQuote[] => {
    const quoteByPaymentMethod = new Map<string, SellQuote>();

    quotes.forEach(quote => {
        if (!quoteByPaymentMethod.has(quote.paymentMethod.id)) {
            quoteByPaymentMethod.set(quote.paymentMethod.id, quote);
        }
    });

    return [...quoteByPaymentMethod.values()].sort((a, b) => b.rate - a.rate);
};

export const getSellFormPaymentMethod = (
    quotes: SellQuote[],
    chosenPaymentMethod: TradingPaymentMethodProps | undefined,
): TradingPaymentMethodProps | undefined => {
    const quotesPerPaymentMethod = getSellQuotesPerPaymentMethod(quotes);
    const offeredQuote =
        quotesPerPaymentMethod.find(quote => quote.paymentMethod.id === chosenPaymentMethod) ??
        quotesPerPaymentMethod[0];

    return offeredQuote?.paymentMethod.id;
};

export const getSellFormProviderQuotes = (
    quotes: SellQuote[],
    paymentMethod: TradingPaymentMethodProps | undefined,
): SellQuote[] => {
    const providerIds = new Set<string>();

    return quotes.filter(quote => {
        if (quote.paymentMethod.id !== paymentMethod || providerIds.has(quote.provider.id)) {
            return false;
        }

        providerIds.add(quote.provider.id);

        return true;
    });
};

export const getSellFormQuote = (
    quotes: SellQuote[],
    { paymentMethod, provider }: SellFormQuoteChoice,
): SellQuote | undefined => {
    const offerQuotes = getSellFormProviderQuotes(
        quotes,
        getSellFormPaymentMethod(quotes, paymentMethod),
    );

    return offerQuotes.find(quote => quote.provider.id === provider) ?? offerQuotes[0];
};
