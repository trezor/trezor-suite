import { type FiatCurrencyCode } from 'invity-api';

import {
    type SellFormAmountChange,
    type SellFormAsset,
    type SellFormCountrySubdivisionChange,
    type TradingCountryCode,
    type TradingPaymentMethodProps,
    changeSellFormAssetThunk,
    sellFormActions,
} from '@suite-common/trading';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import {
    type ApplySellFormFractionParams,
    applySellFormFractionThunk,
    fillSellFormAmountLimitThunk,
} from '../state/sellFormThunks';
import {
    type ContinueSellFormParams,
    continueSellFormThunk,
} from '../thunks/continueSellFormThunk';

export const useSellFormActions = () => {
    const { dispatch } = useServices(injectDispatch);

    return {
        changeAmount: (change: SellFormAmountChange) =>
            dispatch(sellFormActions.amountChanged(change)),
        changeAsset: (asset: SellFormAsset) => dispatch(changeSellFormAssetThunk(asset)),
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
        applyFraction: (params: ApplySellFormFractionParams) =>
            dispatch(applySellFormFractionThunk(params)),
        submit: (params: ContinueSellFormParams) => dispatch(continueSellFormThunk(params)),
    };
};
