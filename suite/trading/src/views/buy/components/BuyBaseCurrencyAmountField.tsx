import { useSelector } from 'react-redux';

import { selectLanguage } from '@suite/settings';
import {
    type BuyFormSelectorState,
    selectBuyFormAmountError,
    selectBuyFormBaseCurrencyAmount,
    selectBuyFormBaseCurrencyRateTicker,
    selectBuyFormIsAmountQuoted,
} from '@suite-common/trading';
import { selectBaseCurrency, selectIsBaseCurrencyInSats } from '@suite-common/wallet-core';

import { BaseCurrencyAmountInput } from '../../../components/BaseCurrencyAmountInput/BaseCurrencyAmountInput';
import { useBaseCurrencyRate } from '../../../hooks/useBaseCurrencyRate';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { useBuyFormQuoteState } from '../hooks/useBuyFormQuoteState';

export const BuyBaseCurrencyAmountField = () => {
    const locale = useSelector(selectLanguage);
    const baseCurrency = useSelector(selectBaseCurrency);
    const isBaseCurrencyInSats = useSelector(selectIsBaseCurrencyInSats);
    const { quote, isLoading: isQuotesLoading } = useBuyFormQuoteState();
    const value = useSelector((state: BuyFormSelectorState) =>
        selectBuyFormBaseCurrencyAmount(state, quote),
    );
    const rateTicker = useSelector(selectBuyFormBaseCurrencyRateTicker);
    const rate = useBaseCurrencyRate(rateTicker);
    const amountError = useSelector(selectBuyFormAmountError);
    const isAmountQuoted = useSelector((state: BuyFormSelectorState) =>
        selectBuyFormIsAmountQuoted(state, 'crypto'),
    );
    const { changeBaseCurrencyAmount } = useBuyFormActions();

    return (
        <BaseCurrencyAmountInput
            value={value}
            onChange={changeBaseCurrencyAmount}
            locale={locale}
            hasError={!!amountError}
            isDisabled={!rate}
            currency={baseCurrency}
            isSatsValue={isBaseCurrencyInSats}
            isLoading={isQuotesLoading && isAmountQuoted}
        />
    );
};
