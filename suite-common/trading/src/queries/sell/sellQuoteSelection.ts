import { type SellQuote } from './sellQuote';
import { type TradingPaymentMethodProps } from '../../types';
import {
    type QuoteRateComparator,
    type TradingFormQuoteChoice,
    getFormPaymentMethod,
    getFormProviderQuotes,
    getFormQuote,
    getQuotesPerPaymentMethod,
} from '../tradingQuoteSelection';

const compareSellQuoteRates: QuoteRateComparator = (a, b) => b.rate - a.rate;

export const getSellQuotesPerPaymentMethod = (quotes: SellQuote[]) =>
    getQuotesPerPaymentMethod(quotes, compareSellQuoteRates);

export const getSellFormPaymentMethod = (
    quotes: SellQuote[],
    chosenPaymentMethod: TradingPaymentMethodProps | undefined,
) => getFormPaymentMethod(quotes, chosenPaymentMethod, compareSellQuoteRates);

export const getSellFormProviderQuotes = getFormProviderQuotes<SellQuote>;

export const getSellFormQuote = (quotes: SellQuote[], choice: TradingFormQuoteChoice) =>
    getFormQuote(quotes, choice, compareSellQuoteRates);
