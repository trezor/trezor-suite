import { type FiatCurrencyCode } from 'invity-api';

import {
    type SellFormAmountChange,
    type SellFormCountrySubdivisionChange,
    type TradingCountryCode,
    type TradingPaymentMethodProps,
    sellFormActions,
} from '@suite-common/trading';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { fillSellFormAmountLimitThunk } from '../state/sellFormThunks';

export const useSellFormActions = () => {
    const { dispatch } = useServices(injectDispatch);

    return {
        changeAmount: (change: SellFormAmountChange) =>
            dispatch(sellFormActions.amountChanged(change)),
        changeFiatCurrency: (fiatCurrency: FiatCurrencyCode) =>
            dispatch(sellFormActions.fiatCurrencyChanged({ fiatCurrency })),
        changeCountry: (country: TradingCountryCode) =>
            dispatch(sellFormActions.countryChanged({ country })),
        changeCountrySubdivision: (change: SellFormCountrySubdivisionChange) =>
            dispatch(sellFormActions.countrySubdivisionChanged(change)),
        changePaymentMethod: (paymentMethod: TradingPaymentMethodProps) =>
            dispatch(sellFormActions.paymentMethodChanged({ paymentMethod })),
        changeProvider: (provider: string) =>
            dispatch(sellFormActions.providerChanged({ provider })),
        fillAmountLimit: () => dispatch(fillSellFormAmountLimitThunk()),
    };
};
