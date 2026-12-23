import { type BuyQuote } from './buyQuote';
import { type TradingPaymentMethodProps } from '../../types';
import {
    type QuoteRateComparator,
    type TradingFormQuoteChoice,
    getFormPaymentMethod,
    getFormProviderQuotes,
    getFormQuote,
    getQuotesPerPaymentMethod,
} from '../tradingQuoteSelection';

const compareBuyQuoteRates: QuoteRateComparator = (a, b) => a.rate - b.rate;

export const getBuyQuotesPerPaymentMethod = (quotes: BuyQuote[]) =>
    getQuotesPerPaymentMethod(quotes, compareBuyQuoteRates);

export const getBuyFormPaymentMethod = (
    quotes: BuyQuote[],
    chosenPaymentMethod: TradingPaymentMethodProps | undefined,
) => getFormPaymentMethod(quotes, chosenPaymentMethod, compareBuyQuoteRates);

export const getBuyFormProviderQuotes = getFormProviderQuotes<BuyQuote>;

export const getBuyFormQuote = (quotes: BuyQuote[], choice: TradingFormQuoteChoice) =>
    getFormQuote(quotes, choice, compareBuyQuoteRates);
