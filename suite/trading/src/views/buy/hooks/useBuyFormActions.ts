import { useMemo } from 'react';

import { type CryptoId, type FiatCurrencyCode } from 'invity-api';

import {
    type TradingCountryCode,
    type TradingPaymentMethodProps,
    tradingThunks,
} from '@suite-common/trading';
import { type AccountKey } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { type TradingFormExternalReceiveChange } from '../../../state/receive/receiveTypes';
import {
    type BuyFormAmountChange,
    type BuyFormCountrySubdivisionChange,
    type BuyFormReceiveAccountAddressChange,
    buyFormActions,
} from '../state/buyFormSlice';
import { restoreBuyFormReceiveAddressThunk, submitBuyFormThunk } from '../state/buyFormThunks';

export const useBuyFormActions = () => {
    const { dispatch } = useServices(injectDispatch);

    return useMemo(
        () => ({
            open: () => {
                dispatch(buyFormActions.opened());
                dispatch(tradingThunks.loadInitialDataThunk({ activeSection: 'buy' }));
                dispatch(restoreBuyFormReceiveAddressThunk());
            },
            close: () => dispatch(buyFormActions.closed()),
            changeAmount: (change: BuyFormAmountChange) =>
                dispatch(buyFormActions.amountChanged(change)),
            changeBaseCurrencyAmount: (amount: string) =>
                dispatch(buyFormActions.amountChanged({ amount, amountInput: 'baseCurrency' })),
            changeAsset: (cryptoId: CryptoId) => dispatch(buyFormActions.assetChanged(cryptoId)),
            changeReceiveAccount: (accountKey: AccountKey) =>
                dispatch(buyFormActions.receiveAccountChanged(accountKey)),
            changeReceiveAccountAddress: (change: BuyFormReceiveAccountAddressChange) =>
                dispatch(buyFormActions.receiveAccountAddressChanged(change)),
            changeExternalReceiveAddress: (change: TradingFormExternalReceiveChange) =>
                dispatch(buyFormActions.externalReceiveAddressChanged(change)),
            changeFiatCurrency: (fiatCurrency: FiatCurrencyCode) =>
                dispatch(buyFormActions.fiatCurrencyChanged(fiatCurrency)),
            changeCountry: (country: TradingCountryCode) =>
                dispatch(buyFormActions.countryChanged(country)),
            changeCountrySubdivision: (change: BuyFormCountrySubdivisionChange) =>
                dispatch(buyFormActions.countrySubdivisionChanged(change)),
            changePaymentMethod: (paymentMethod: TradingPaymentMethodProps) =>
                dispatch(buyFormActions.paymentMethodChanged(paymentMethod)),
            submit: () => dispatch(submitBuyFormThunk()),
        }),
        [dispatch],
    );
};
