import { useSelector } from 'react-redux';

import {
    buildTradingFiatOption,
    selectSellFormFiatCurrency,
    useTradingSellSupportedFiatCurrencies,
} from '@suite-common/trading';

import { CurrencyPicker } from '../../../components/CurrencyPicker/CurrencyPicker';
import {
    mapCurrenciesToCurrencyPickerOptions,
    mapCurrencyToCurrencyPickerOption,
} from '../../../components/CurrencyPicker/currencyPickerMapper';
import { useSellFormActions } from '../hooks/useSellFormActions';

export const SellFiatCurrencyField = () => {
    const fiatCurrency = useSelector(selectSellFormFiatCurrency);
    const fiatCurrencies = useTradingSellSupportedFiatCurrencies();
    const { changeFiatCurrency } = useSellFormActions();

    const fiatOptions = Array.from(fiatCurrencies ?? [], buildTradingFiatOption);

    return (
        <CurrencyPicker
            value={mapCurrencyToCurrencyPickerOption(buildTradingFiatOption(fiatCurrency))}
            options={mapCurrenciesToCurrencyPickerOptions(fiatOptions)}
            onSelect={option => {
                const nextOption = fiatOptions.find(({ value }) => value === option.value);

                if (nextOption) {
                    changeFiatCurrency(nextOption.value);
                }
            }}
        />
    );
};
