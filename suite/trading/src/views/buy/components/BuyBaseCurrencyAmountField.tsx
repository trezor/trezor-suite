import { selectLanguage } from '@suite/settings';
import { selectBaseCurrency, selectIsBaseCurrencyInSats } from '@suite-common/wallet-core';

import { BaseCurrencyAmountInput } from '../../../components/BaseCurrencyAmountInput/BaseCurrencyAmountInput';
import { useBaseCurrencyRate } from '../../../hooks/useBaseCurrencyRate';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { useBuyFormSelector } from '../hooks/useBuyFormSelector';
import {
    selectBuyFormAmountError,
    selectBuyFormBaseCurrencyAmount,
    selectBuyFormBaseCurrencyRateTicker,
    selectBuyFormIsAmountLoading,
} from '../state/buyFormSelectors';

export const BuyBaseCurrencyAmountField = () => {
    const locale = useBuyFormSelector(selectLanguage);
    const baseCurrency = useBuyFormSelector(selectBaseCurrency);
    const isBaseCurrencyInSats = useBuyFormSelector(selectIsBaseCurrencyInSats);
    const value = useBuyFormSelector(selectBuyFormBaseCurrencyAmount);
    const rateTicker = useBuyFormSelector(selectBuyFormBaseCurrencyRateTicker);
    const rate = useBaseCurrencyRate(rateTicker);
    const amountError = useBuyFormSelector(selectBuyFormAmountError);
    const isLoading = useBuyFormSelector(state => selectBuyFormIsAmountLoading(state, 'crypto'));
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
