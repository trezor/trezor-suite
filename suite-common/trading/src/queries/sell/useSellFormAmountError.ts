import { useSelector } from 'react-redux';

import { useSellFormQuote } from './useSellFormQuote';
import {
    type SellFormSelectorState,
    selectSellFormAmountError,
    selectSellFormAmountInCrypto,
    selectSellFormQuoteBalanceError,
} from '../../forms/sell/sellFormSelectors';
import { type TradingAmountType } from '../../types';

export const useSellFormAmountError = (side: TradingAmountType | 'base-currency') => {
    const { quote, isLoading: isQuoteLoading } = useSellFormQuote();
    const amountError = useSelector((state: SellFormSelectorState) => {
        const amountInCrypto = selectSellFormAmountInCrypto(state);
        const typedAmountError = selectSellFormAmountError(state);
        const getQuoteBalanceError = () =>
            amountInCrypto || isQuoteLoading
                ? undefined
                : selectSellFormQuoteBalanceError(state, quote);

        if (side === 'base-currency') {
            return typedAmountError ?? getQuoteBalanceError();
        }

        if (side === 'crypto') {
            return amountInCrypto ? typedAmountError : getQuoteBalanceError();
        }

        return amountInCrypto ? undefined : typedAmountError;
    });

    return { amountError, isQuoteLoading };
};
