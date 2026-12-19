import { type BuyTrade } from 'invity-api';

import { bestBuyQuotePerPaymentMethodProjection } from '../../selectors/tradingSelectors';
import { type TradingPaymentMethodProps } from '../../types';
import { getTradingQuotesByPaymentMethod, getTradingQuotesDedupedByProvider } from '../../utils';

export type BuyFormQuoteChoice = {
    paymentMethod: TradingPaymentMethodProps | undefined;
    provider: string | undefined;
};

/**
 * The best quote of each payment method, best first.
 */
export const getBuyQuotesPerPaymentMethod = (quotes: BuyTrade[]) =>
    bestBuyQuotePerPaymentMethodProjection(quotes.filter(quote => !!quote.rate));

/**
 * The payment method the form offers: the chosen one while a quote offers it, otherwise the one of the best quote.
 */
export const getBuyFormPaymentMethod = (
    quotes: BuyTrade[],
    chosenPaymentMethod: TradingPaymentMethodProps | undefined,
): TradingPaymentMethodProps | undefined => {
    const quotesPerPaymentMethod = getBuyQuotesPerPaymentMethod(quotes);
    const offeredQuote =
        quotesPerPaymentMethod.find(quote => quote.paymentMethod === chosenPaymentMethod) ??
        quotesPerPaymentMethod[0];

    return offeredQuote?.paymentMethod;
};

/**
 * One quote per provider for the payment method, as the provider picker offers them.
 */
export const getBuyFormOfferQuotes = (
    quotes: BuyTrade[],
    paymentMethod: TradingPaymentMethodProps | undefined,
) =>
    paymentMethod
        ? getTradingQuotesDedupedByProvider(
              getTradingQuotesByPaymentMethod<'buy'>(quotes, paymentMethod),
          )
        : [];

/**
 * The quote the form continues with: the chosen provider's for the offered payment method, otherwise
 * the first one for it.
 */
export const getBuyFormQuote = (
    quotes: BuyTrade[],
    { paymentMethod, provider }: BuyFormQuoteChoice,
): BuyTrade | undefined => {
    const offeredPaymentMethod = getBuyFormPaymentMethod(quotes, paymentMethod);

    if (!offeredPaymentMethod) {
        return undefined;
    }

    const quotesByPaymentMethod = getTradingQuotesByPaymentMethod<'buy'>(
        quotes,
        offeredPaymentMethod,
    );
    const providerQuote =
        provider === undefined
            ? undefined
            : quotesByPaymentMethod.find(quote => quote.exchange === provider);

    return providerQuote ?? quotesByPaymentMethod[0];
};
