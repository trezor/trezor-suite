import { buildTradingFiatOption } from '@suite-common/trading';

import { useBuyFiatCurrencyOptions } from './useBuyFiatCurrencyOptions';
import { CurrencyPicker } from '../../../../components/CurrencyPicker/CurrencyPicker';
import {
    mapCurrenciesToCurrencyPickerOptions,
    mapCurrencyToCurrencyPickerOption,
} from '../../../../components/CurrencyPicker/currencyPickerMapper';
import { useBuyFormActions } from '../../hooks/useBuyFormActions';
import { useBuyFormSelector } from '../../hooks/useBuyFormSelector';
import { selectBuyFormFiatCurrency } from '../../state/buyFormSelectors';

export const BuyFiatCurrencyField = () => {
    const fiatCurrency = useBuyFormSelector(selectBuyFormFiatCurrency);
    const fiatCurrencies = useBuyFiatCurrencyOptions();
    const { changeFiatCurrency } = useBuyFormActions();

    const fiatOptions = fiatCurrencies.map(buildTradingFiatOption);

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
