import { selectLanguage } from '@suite/settings';
import { selectBaseCurrency, selectIsBaseCurrencyInSats } from '@suite-common/wallet-core';

import { BaseCurrencyAmountInput } from '../../../components/BaseCurrencyAmountInput/BaseCurrencyAmountInput';
import { useBaseCurrencyRate } from '../../../hooks/useBaseCurrencyRate';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { useBuyFormValue } from '../hooks/useBuyFormValue';
import {
    selectBuyFormAmountError,
    selectBuyFormBaseCurrencyAmount,
    selectBuyFormBaseCurrencyRateTicker,
    selectBuyFormIsAmountLoading,
} from '../state/buyFormSelectors';

export const BuyBaseCurrencyAmountField = () => {
    const locale = useBuyFormValue(selectLanguage);
    const baseCurrency = useBuyFormValue(selectBaseCurrency);
    const isBaseCurrencyInSats = useBuyFormValue(selectIsBaseCurrencyInSats);
    const value = useBuyFormValue(selectBuyFormBaseCurrencyAmount);
    const rateTicker = useBuyFormValue(selectBuyFormBaseCurrencyRateTicker);
    const rate = useBaseCurrencyRate(rateTicker);
    const amountError = useBuyFormValue(selectBuyFormAmountError);
    const isLoading = useBuyFormValue(state => selectBuyFormIsAmountLoading(state, 'crypto'));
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
            isLoading={isLoading}
        />
    );
};
