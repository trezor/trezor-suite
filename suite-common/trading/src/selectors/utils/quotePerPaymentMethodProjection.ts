type QuoteWithPaymentMethod<TPaymentMethod extends string> = {
    paymentMethod?: TPaymentMethod;
    paymentMethodName?: string;
    rate?: number;
};

type QuoteWithValidPaymentMethod<
    TPaymentMethod extends string,
    TQuote extends QuoteWithPaymentMethod<TPaymentMethod>,
> = TQuote & {
    paymentMethod: TPaymentMethod;
    paymentMethodName: string;
};

const hasValidPaymentMethod = <
    TPaymentMethod extends string,
    TQuote extends QuoteWithPaymentMethod<TPaymentMethod>,
>(
    quote: TQuote,
): quote is QuoteWithValidPaymentMethod<TPaymentMethod, TQuote> =>
    !!quote.paymentMethod && !!quote.paymentMethodName;

export const bestQuotePerPaymentMethodProjection = <
    TPaymentMethod extends string,
    TQuote extends QuoteWithPaymentMethod<TPaymentMethod>,
>(
    quotes: TQuote[],
    sortRates: (aRate: number, bRate: number) => number,
) => {
    const bestQuoteByPaymentMethodMap = quotes.reduce((quotesByPaymentMethodMap, quote) => {
        if (
            hasValidPaymentMethod<TPaymentMethod, TQuote>(quote) &&
            !quotesByPaymentMethodMap.has(quote.paymentMethod)
        ) {
            quotesByPaymentMethodMap.set(quote.paymentMethod, quote);
        }

        return quotesByPaymentMethodMap;
    }, new Map<TPaymentMethod, QuoteWithValidPaymentMethod<TPaymentMethod, TQuote>>());

    return [...bestQuoteByPaymentMethodMap.values()].sort(({ rate: aRate }, { rate: bRate }) =>
        sortRates(aRate ?? 0, bRate ?? 0),
    );
};
