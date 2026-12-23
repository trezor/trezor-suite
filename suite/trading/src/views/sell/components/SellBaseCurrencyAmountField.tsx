import { useSelector } from 'react-redux';

import { selectLanguage } from '@suite/settings';
import {
    selectSellFormBaseCurrencyRateTicker,
    useSellFormAmountError,
    useSellFormBaseCurrencyAmount,
} from '@suite-common/trading';
import { selectBaseCurrency, selectIsBaseCurrencyInSats } from '@suite-common/wallet-core';

import { BaseCurrencyAmountInput } from '../../../components/BaseCurrencyAmountInput/BaseCurrencyAmountInput';
import { useBaseCurrencyRate } from '../../../hooks/useBaseCurrencyRate';
import { useSellFormActions } from '../hooks/useSellFormActions';

export const SellBaseCurrencyAmountField = () => {
    const locale = useSelector(selectLanguage);
    const baseCurrency = useSelector(selectBaseCurrency);
    const isBaseCurrencyInSats = useSelector(selectIsBaseCurrencyInSats);
    const rateTicker = useSelector(selectSellFormBaseCurrencyRateTicker);
    const { amountError } = useSellFormAmountError('base-currency');
    const rate = useBaseCurrencyRate(rateTicker);
    const { value, isLoading } = useSellFormBaseCurrencyAmount();
    const { changeAmount } = useSellFormActions();

    return (
        <BaseCurrencyAmountInput
            value={value}
            onChange={amount => changeAmount({ amount, amountInput: 'base-currency' })}
            locale={locale}
            hasError={!!amountError}
            isDisabled={!rate}
            currency={baseCurrency}
            isSatsValue={isBaseCurrencyInSats}
            isLoading={isLoading}
        />
    );
};
