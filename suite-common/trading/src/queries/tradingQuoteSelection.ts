import { type TradingPaymentMethodProps } from '../types';

type SelectableQuote = {
    paymentMethod: { id: TradingPaymentMethodProps };
    provider: { id: string };
    rate: number;
};

export type QuoteRateComparator = (a: SelectableQuote, b: SelectableQuote) => number;

export type TradingFormQuoteChoice = {
    paymentMethod: TradingPaymentMethodProps | undefined;
    provider: string | undefined;
};

export const getQuotesPerPaymentMethod = <T extends SelectableQuote>(
    quotes: T[],
    compareRates: QuoteRateComparator,
): T[] => {
    const quoteByPaymentMethod = new Map<string, T>();

    quotes.forEach(quote => {
        if (!quoteByPaymentMethod.has(quote.paymentMethod.id)) {
            quoteByPaymentMethod.set(quote.paymentMethod.id, quote);
        }
    });

    return [...quoteByPaymentMethod.values()].sort(compareRates);
};

export const getFormPaymentMethod = <T extends SelectableQuote>(
    quotes: T[],
    chosenPaymentMethod: TradingPaymentMethodProps | undefined,
    compareRates: QuoteRateComparator,
): TradingPaymentMethodProps | undefined => {
    const quotesPerPaymentMethod = getQuotesPerPaymentMethod(quotes, compareRates);
    const offeredQuote =
        quotesPerPaymentMethod.find(quote => quote.paymentMethod.id === chosenPaymentMethod) ??
        quotesPerPaymentMethod[0];

    return offeredQuote?.paymentMethod.id;
};

export const getFormProviderQuotes = <T extends SelectableQuote>(
    quotes: T[],
    paymentMethod: TradingPaymentMethodProps | undefined,
): T[] => {
    const providerIds = new Set<string>();

    return quotes.filter(quote => {
        if (quote.paymentMethod.id !== paymentMethod || providerIds.has(quote.provider.id)) {
            return false;
        }

        providerIds.add(quote.provider.id);

        return true;
    });
};

export const getFormQuote = <T extends SelectableQuote>(
    quotes: T[],
    { paymentMethod, provider }: TradingFormQuoteChoice,
    compareRates: QuoteRateComparator,
): T | undefined => {
    const offerQuotes = getFormProviderQuotes(
        quotes,
        getFormPaymentMethod(quotes, paymentMethod, compareRates),
    );

    return offerQuotes.find(quote => quote.provider.id === provider) ?? offerQuotes[0];
};
