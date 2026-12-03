import { type PayloadAction, createSlice } from '@reduxjs/toolkit';
import { type CryptoId, type FiatCurrencyCode } from 'invity-api';

import { type TradingCountryCode, type TradingPaymentMethodProps } from '@suite-common/trading';
import { type AccountKey } from '@suite-common/wallet-types';

import {
    type TradingFormExternalReceiveChange,
    type TradingFormReceive,
} from '../../../state/receive/receiveTypes';

const sliceName = 'tradingBuyForm';

export type BuyFormAmountInput = 'fiat' | 'crypto' | 'baseCurrency';

export type TradingBuyFormState = {
    amount: string;
    amountInput: BuyFormAmountInput;
    fiatCurrency: FiatCurrencyCode | undefined;
    cryptoId: CryptoId | undefined;
    receive: TradingFormReceive | undefined;
    country: TradingCountryCode | undefined;
    countrySubdivision: string | undefined;
    paymentMethod: TradingPaymentMethodProps | undefined;
    isOpen: boolean;
    isFetchingQuotes: boolean;
};

export type TradingBuyFormRootState = {
    tradingBuyForm: TradingBuyFormState;
};

export type BuyFormAmountChange = Pick<TradingBuyFormState, 'amount' | 'amountInput'>;

export type BuyFormReceiveAccountAddressChange = {
    accountKey: AccountKey;
    address: string;
};

export type BuyFormCountrySubdivisionChange = {
    country: TradingCountryCode;
    countrySubdivision: string;
};

const buyFormInitialState: TradingBuyFormState = {
    amount: '',
    amountInput: 'fiat',
    fiatCurrency: undefined,
    cryptoId: undefined,
    receive: undefined,
    country: undefined,
    countrySubdivision: undefined,
    paymentMethod: undefined,
    isOpen: false,
    isFetchingQuotes: false,
};

const buyFormSlice = createSlice({
    name: sliceName,
    initialState: buyFormInitialState,
    reducers: {
        opened(state: TradingBuyFormState) {
            state.isOpen = true;
        },
        closed(state: TradingBuyFormState) {
            state.isOpen = false;
            state.isFetchingQuotes = false;
        },
        amountChanged(state: TradingBuyFormState, action: PayloadAction<BuyFormAmountChange>) {
            state.amount = action.payload.amount;
            state.amountInput = action.payload.amountInput;
        },
        assetChanged(state: TradingBuyFormState, action: PayloadAction<CryptoId>) {
            state.cryptoId = action.payload;
            state.receive = undefined;
        },
        receiveAccountChanged(state: TradingBuyFormState, action: PayloadAction<AccountKey>) {
            state.receive = { type: 'account', accountKey: action.payload };
        },
        receiveAccountAddressChanged(
            state: TradingBuyFormState,
            action: PayloadAction<BuyFormReceiveAccountAddressChange>,
        ) {
            state.receive = { type: 'account', ...action.payload };
        },
        externalReceiveAddressChanged(
            state: TradingBuyFormState,
            action: PayloadAction<TradingFormExternalReceiveChange>,
        ) {
            state.receive = { type: 'external', ...action.payload };
        },
        fiatCurrencyChanged(state: TradingBuyFormState, action: PayloadAction<FiatCurrencyCode>) {
            state.fiatCurrency = action.payload;
        },
        countryChanged(state: TradingBuyFormState, action: PayloadAction<TradingCountryCode>) {
            state.country = action.payload;
            state.countrySubdivision = undefined;
        },
        countrySubdivisionChanged(
            state: TradingBuyFormState,
            action: PayloadAction<BuyFormCountrySubdivisionChange>,
        ) {
            state.country = action.payload.country;
            state.countrySubdivision = action.payload.countrySubdivision;
        },
        paymentMethodChanged(
            state: TradingBuyFormState,
            action: PayloadAction<TradingPaymentMethodProps>,
        ) {
            state.paymentMethod = action.payload;
        },
        quotesFetchStarted(state: TradingBuyFormState) {
            state.isFetchingQuotes = true;
        },
        quotesFetchFinished(state: TradingBuyFormState) {
            state.isFetchingQuotes = false;
        },
    },
    // TEMPORARY(POC): clear on tab switch disabled so testers can verify the form restores from the
    // slice (simulates returning from confirm). Restore once the confirm flow is wired.
    // extraReducers: builder => {
    //     builder.addCase(tradingBuyActions.clearQuotesAndParams, (state: TradingBuyFormState) => ({
    //         ...buyFormInitialState,
    //         isOpen: state.isOpen,
    //         isFetchingQuotes: state.isFetchingQuotes,
    //     }));
    // },
});

export const buyFormActions = buyFormSlice.actions;
export const buyFormReducer = buyFormSlice.reducer;
