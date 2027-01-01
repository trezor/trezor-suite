import { useSelector } from 'react-redux';

import { selectLanguage } from '@suite/settings';
import {
    selectBuyFormAmountError,
    selectBuyFormBaseCurrencyRateTicker,
    useBuyFormBaseCurrencyAmount,
} from '@suite-common/trading';
import { selectBaseCurrency, selectIsBaseCurrencyInSats } from '@suite-common/wallet-core';

import { BaseCurrencyAmountInput } from '../../../components/BaseCurrencyAmountInput/BaseCurrencyAmountInput';
import { useBaseCurrencyRate } from '../../../hooks/useBaseCurrencyRate';
import { useBuyFormActions } from '../hooks/useBuyFormActions';

export const BuyBaseCurrencyAmountField = () => {
    const locale = useSelector(selectLanguage);
    const baseCurrency = useSelector(selectBaseCurrency);
    const isBaseCurrencyInSats = useSelector(selectIsBaseCurrencyInSats);
    const rateTicker = useSelector(selectBuyFormBaseCurrencyRateTicker);
    const rate = useBaseCurrencyRate(rateTicker);
    const amountError = useSelector(selectBuyFormAmountError);
    const { value, isLoading } = useBuyFormBaseCurrencyAmount();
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
