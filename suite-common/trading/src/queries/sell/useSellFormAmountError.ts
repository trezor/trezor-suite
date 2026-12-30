import { useSelector } from 'react-redux';

import { useSellFormCompose } from './useSellFormCompose';
import { useSellFormQuote } from './useSellFormQuote';
import {
    type SellFormSelectorState,
    selectSellFormAmountError,
    selectSellFormAmountInCrypto,
    selectSellFormQuoteBalanceError,
} from '../../forms/sell/sellFormSelectors';
import { type TradingAmountType } from '../../types';

export const useSellFormAmountError = (side: TradingAmountType | 'base-currency') => {
    const { quote, isQuotePending } = useSellFormQuote();
    const { error: composeError } = useSellFormCompose();
    const amountError = useSelector((state: SellFormSelectorState) => {
        const amountInCrypto = selectSellFormAmountInCrypto(state);
        const typedAmountError = selectSellFormAmountError(state);
        const getQuoteBalanceError = () =>
            amountInCrypto || isQuotePending
                ? undefined
                : selectSellFormQuoteBalanceError(state, quote);

        if (side === 'base-currency') {
            return typedAmountError ?? getQuoteBalanceError() ?? composeError;
        }

        if (side === 'crypto') {
            return (amountInCrypto ? typedAmountError : getQuoteBalanceError()) ?? composeError;
        }

        return amountInCrypto ? undefined : typedAmountError;
    });

    return { amountError, isQuotePending };
};
