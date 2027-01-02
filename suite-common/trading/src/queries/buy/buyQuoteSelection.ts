import { type BuyQuote } from './buyQuote';
import { type TradingPaymentMethodProps } from '../../types';

export type BuyFormQuoteChoice = {
    paymentMethod: TradingPaymentMethodProps | undefined;
    provider: string | undefined;
};

/**
 * The first quote of each payment method, lowest rate first, as the payment method picker offers them.
 */
export const getBuyQuotesPerPaymentMethod = (quotes: BuyQuote[]): BuyQuote[] => {
    const quoteByPaymentMethod = new Map<string, BuyQuote>();

    quotes.forEach(quote => {
        if (!quoteByPaymentMethod.has(quote.paymentMethod.id)) {
            quoteByPaymentMethod.set(quote.paymentMethod.id, quote);
        }
    });

    return [...quoteByPaymentMethod.values()].sort((a, b) => a.rate - b.rate);
};

/**
 * The payment method the form offers: the chosen one while a quote offers it, otherwise the one of the
 * lowest rate.
 */
export const getBuyFormPaymentMethod = (
    quotes: BuyQuote[],
    chosenPaymentMethod: TradingPaymentMethodProps | undefined,
): TradingPaymentMethodProps | undefined => {
    const quotesPerPaymentMethod = getBuyQuotesPerPaymentMethod(quotes);
    const offeredQuote =
        quotesPerPaymentMethod.find(quote => quote.paymentMethod.id === chosenPaymentMethod) ??
        quotesPerPaymentMethod[0];

    return offeredQuote?.paymentMethod.id;
};

/**
 * The first quote of each provider for the payment method, in the order the API sent them.
 */
export const getBuyFormProviderQuotes = (
    quotes: BuyQuote[],
    paymentMethod: TradingPaymentMethodProps | undefined,
): BuyQuote[] => {
    const providerIds = new Set<string>();

    return quotes.filter(quote => {
        if (quote.paymentMethod.id !== paymentMethod || providerIds.has(quote.provider.id)) {
            return false;
        }

        providerIds.add(quote.provider.id);

        return true;
    });
};

/**
 * The quote the form continues with: the chosen provider's for the offered payment method, otherwise
 * the first one for it.
 */
export const getBuyFormQuote = (
    quotes: BuyQuote[],
    { paymentMethod, provider }: BuyFormQuoteChoice,
): BuyQuote | undefined => {
    const offerQuotes = getBuyFormProviderQuotes(
        quotes,
        getBuyFormPaymentMethod(quotes, paymentMethod),
    );

    return offerQuotes.find(quote => quote.provider.id === provider) ?? offerQuotes[0];
};
