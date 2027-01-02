import { useSelector } from 'react-redux';

import { useSellFormQuote } from './useSellFormQuote';
import {
    type SellFormSelectorState,
    selectSellFormBaseCurrencyAmount,
    selectSellFormCryptoAmount,
    selectSellFormFiatAmount,
    selectSellFormIsAmountFromQuote,
} from '../../forms/sell/sellFormSelectors';
import { type TradingAmountType } from '../../types';

const useIsAmountLoading = (side: TradingAmountType, isQuoteLoading: boolean) => {
    const isAmountFromQuote = useSelector((state: SellFormSelectorState) =>
        selectSellFormIsAmountFromQuote(state, side),
    );

    return isAmountFromQuote && isQuoteLoading;
};

export const useSellFormAmount = (side: TradingAmountType) => {
    const { quote, isLoading: isQuoteLoading } = useSellFormQuote();
    const value = useSelector((state: SellFormSelectorState) =>
        side === 'crypto'
            ? selectSellFormCryptoAmount(state, quote)
            : selectSellFormFiatAmount(state, quote),
    );
    const isLoading = useIsAmountLoading(side, isQuoteLoading);

    return { value, isLoading };
};

export const useSellFormBaseCurrencyAmount = () => {
    const { quote, isLoading: isQuoteLoading } = useSellFormQuote();
    const value = useSelector((state: SellFormSelectorState) =>
        selectSellFormBaseCurrencyAmount(state, quote),
    );
    const isLoading = useIsAmountLoading('crypto', isQuoteLoading);

    return { value, isLoading };
};
