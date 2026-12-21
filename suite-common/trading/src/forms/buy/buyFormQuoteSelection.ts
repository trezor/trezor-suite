import { type BuyFormState } from './buyFormSlice';
import {
    type BuyQuote,
    type BuyQuotePaymentMethod,
    type BuyQuoteProvider,
} from '../../queries/buy/buyQuote';

type BuyFormQuoteChoice = Pick<BuyFormState, 'paymentMethod' | 'provider'>;

/**
 * The best quote of each payment method, best first.
 */
export const getBuyQuotesPerPaymentMethod = (quotes: BuyQuote[]) => {
    const best = new Map<BuyQuotePaymentMethod['id'], BuyQuote>();
    for (const quote of quotes) {
        const current = best.get(quote.paymentMethod.id);
        if (!current || quote.rate < current.rate) {
            best.set(quote.paymentMethod.id, quote);
        }
    }

    return Array.from(best.values()).toSorted((a, b) => a.rate - b.rate);
};

/**
 * The payment method the form offers: the chosen one while a quote offers it, otherwise the one of the best quote.
 */
export const getBuyFormPaymentMethod = (
    quotes: BuyQuote[],
    chosenPaymentMethod: BuyQuotePaymentMethod['id'] | undefined,
): BuyQuotePaymentMethod['id'] | undefined => {
    if (
        chosenPaymentMethod &&
        quotes.some(quote => quote.paymentMethod.id === chosenPaymentMethod)
    ) {
        return chosenPaymentMethod;
    }

    return getBuyQuotesPerPaymentMethod(quotes)[0]?.paymentMethod.id;
};

/**
 * One quote per provider for the payment method, as the provider picker offers them.
 */
export const getBuyFormOfferQuotes = (
    quotes: BuyQuote[],
    paymentMethod: BuyQuotePaymentMethod['id'] | undefined,
) => {
    const providers = new Set<BuyQuoteProvider['id']>();

    return quotes.filter(quote => {
        if (quote.paymentMethod.id !== paymentMethod || providers.has(quote.provider.id)) {
            return false;
        }
        providers.add(quote.provider.id);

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
    const offeredPaymentMethod = getBuyFormPaymentMethod(quotes, paymentMethod);

    let firstOffer: BuyQuote | undefined;
    for (const quote of quotes) {
        if (quote.paymentMethod.id !== offeredPaymentMethod) {
            continue;
        }

        if (quote.provider.id === provider) {
            return quote;
        }

        firstOffer ??= quote;
    }

    return firstOffer;
};
