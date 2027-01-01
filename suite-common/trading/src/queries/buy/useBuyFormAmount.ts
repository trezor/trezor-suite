import { useSelector } from 'react-redux';

import { useBuyFormQuote } from './useBuyFormQuote';
import {
    type BuyFormSelectorState,
    selectBuyFormBaseCurrencyAmount,
    selectBuyFormCryptoAmount,
    selectBuyFormFiatAmount,
    selectBuyFormIsAmountFromQuote,
} from '../../forms/buy/buyFormSelectors';

type BuyFormAmountSide = 'fiat' | 'crypto';

const useIsAmountLoading = (side: BuyFormAmountSide, isQuoteLoading: boolean) => {
    const isAmountFromQuote = useSelector((state: BuyFormSelectorState) =>
        selectBuyFormIsAmountFromQuote(state, side),
    );

    return isAmountFromQuote && isQuoteLoading;
};

/**
 * The amount of the side, typed or from the quote. Only an amount from the quote loads with the
 * quotes.
 */
export const useBuyFormAmount = (side: BuyFormAmountSide) => {
    const { quote, isLoading: isQuoteLoading } = useBuyFormQuote();
    const value = useSelector((state: BuyFormSelectorState) =>
        side === 'crypto'
            ? selectBuyFormCryptoAmount(state, quote)
            : selectBuyFormFiatAmount(state, quote),
    );
    const isLoading = useIsAmountLoading(side, isQuoteLoading);

    return { value, isLoading };
};

/**
 * The crypto amount in the base currency. It loads whenever the crypto amount does.
 */
export const useBuyFormBaseCurrencyAmount = () => {
    const { quote, isLoading: isQuoteLoading } = useBuyFormQuote();
    const value = useSelector((state: BuyFormSelectorState) =>
        selectBuyFormBaseCurrencyAmount(state, quote),
    );
    const isLoading = useIsAmountLoading('crypto', isQuoteLoading);

    return { value, isLoading };
};
