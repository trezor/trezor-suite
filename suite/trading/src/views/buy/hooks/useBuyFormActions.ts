import { type CryptoId, type FiatCurrencyCode } from 'invity-api';

import {
    type BuyFormAmountChange,
    type BuyFormCountrySubdivisionChange,
    type BuyFormReceiveAccountAddressChange,
    type BuyQuote,
    type ExternalReceiveChange,
    type TradingCountryCode,
    type TradingPaymentMethodProps,
    buyFormActions,
    changeBuyFormAssetThunk,
} from '@suite-common/trading';
import { type AccountKey } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { fillBuyFormAmountLimitThunk } from '../state/buyFormThunks';
import { continueBuyFormThunk } from '../thunks/continueBuyFormThunk';

export const useBuyFormActions = () => {
    const { dispatch } = useServices(injectDispatch);

    return {
        changeAmount: (change: BuyFormAmountChange) =>
            dispatch(buyFormActions.amountChanged(change)),
        changeBaseCurrencyAmount: (amount: string) =>
            dispatch(buyFormActions.amountChanged({ amount, amountInput: 'base-currency' })),
        changeAsset: (cryptoId: CryptoId) => dispatch(changeBuyFormAssetThunk(cryptoId)),
        changeReceiveAccount: (accountKey: AccountKey) =>
            dispatch(buyFormActions.receiveAccountChanged({ accountKey })),
        changeReceiveAccountAddress: (change: BuyFormReceiveAccountAddressChange) =>
            dispatch(buyFormActions.receiveAccountAddressChanged(change)),
        changeExternalReceiveAddress: (change: ExternalReceiveChange) =>
            dispatch(buyFormActions.externalReceiveAddressChanged(change)),
        changeFiatCurrency: (fiatCurrency: FiatCurrencyCode) =>
            dispatch(buyFormActions.fiatCurrencyChanged({ fiatCurrency })),
        changeCountry: (country: TradingCountryCode) =>
            dispatch(buyFormActions.countryChanged({ country })),
        changeCountrySubdivision: (change: BuyFormCountrySubdivisionChange) =>
            dispatch(buyFormActions.countrySubdivisionChanged(change)),
        changePaymentMethod: (paymentMethod: TradingPaymentMethodProps) =>
            dispatch(buyFormActions.paymentMethodChanged({ paymentMethod })),
        changeProvider: (provider: string) =>
            dispatch(buyFormActions.providerChanged({ provider })),
        fillAmountLimit: () => dispatch(fillBuyFormAmountLimitThunk()),
        submit: (quote: BuyQuote) => dispatch(continueBuyFormThunk({ quote })),
    };
};
