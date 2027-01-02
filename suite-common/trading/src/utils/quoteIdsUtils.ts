type QuoteIds = {
    paymentId?: string;
    orderId?: string;
};

export const withQuoteIds = <TQuote extends QuoteIds>(quote: TQuote): TQuote => ({
    ...quote,
    paymentId: quote.paymentId || crypto.randomUUID(),
    orderId: crypto.randomUUID(),
});
