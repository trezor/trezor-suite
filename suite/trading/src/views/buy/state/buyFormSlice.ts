import { type PayloadAction, createSlice } from '@reduxjs/toolkit';
import { type CryptoId, type FiatCurrencyCode } from 'invity-api';

import {
    TRADING_DEFAULT_CRYPTO_CURRENCY,
    TRADING_DEFAULT_PAYMENT_METHOD,
    type TradingCountryCode,
    type TradingPaymentMethodProps,
    getCryptoId,
} from '@suite-common/trading';
import { type AccountKey } from '@suite-common/wallet-types';

const sliceName = 'tradingForms/buy';

export type BuyFormAmountInput = 'fiat' | 'crypto' | 'baseCurrency';

export type BuyFormState = {
    amount: string;
    amountInput: BuyFormAmountInput;
    fiatCurrency: FiatCurrencyCode | undefined;
    cryptoId: CryptoId | undefined;
    receiveAccountKey: AccountKey | undefined;
    country: TradingCountryCode | undefined;
    countrySubdivision: string | undefined;
    paymentMethod: TradingPaymentMethodProps;
    isOpen: boolean;
    isFetchingQuotes: boolean;
};

export type BuyFormRootState = {
    tradingForms: { buy: BuyFormState };
};

export type BuyFormAmountChange = Pick<BuyFormState, 'amount' | 'amountInput'>;

export type BuyFormCountrySubdivisionChange = {
    country: TradingCountryCode;
    countrySubdivision: string;
};

const buyFormInitialState: BuyFormState = {
    amount: '',
    amountInput: 'fiat',
    fiatCurrency: undefined,
    cryptoId: undefined,
    receiveAccountKey: undefined,
    country: undefined,
    countrySubdivision: undefined,
    paymentMethod: TRADING_DEFAULT_PAYMENT_METHOD,
    isOpen: false,
    isFetchingQuotes: false,
};

const buyFormSlice = createSlice({
    name: sliceName,
    initialState: buyFormInitialState,
    reducers: {
        opened(state: BuyFormState) {
            state.isOpen = true;
        },
        closed(state: BuyFormState) {
            state.isOpen = false;
            state.isFetchingQuotes = false;
        },
        amountChanged(state: BuyFormState, action: PayloadAction<BuyFormAmountChange>) {
            state.amount = action.payload.amount;
            state.amountInput = action.payload.amountInput;
        },
        assetChanged(state: BuyFormState, action: PayloadAction<CryptoId>) {
            state.cryptoId = action.payload;
            state.receiveAccountKey = undefined;
        },
        receiveAccountChanged(state: BuyFormState, action: PayloadAction<AccountKey>) {
            state.receiveAccountKey = action.payload;
        },
        fiatCurrencyChanged(state: BuyFormState, action: PayloadAction<FiatCurrencyCode>) {
            state.fiatCurrency = action.payload;
        },
        countryChanged(state: BuyFormState, action: PayloadAction<TradingCountryCode>) {
            state.country = action.payload;
            state.countrySubdivision = undefined;
        },
        countrySubdivisionChanged(
            state: BuyFormState,
            action: PayloadAction<BuyFormCountrySubdivisionChange>,
        ) {
            state.country = action.payload.country;
            state.countrySubdivision = action.payload.countrySubdivision;
        },
        paymentMethodChanged(
            state: BuyFormState,
            action: PayloadAction<TradingPaymentMethodProps>,
        ) {
            state.paymentMethod = action.payload;
        },
        quotesFetchStarted(state: BuyFormState) {
            state.isFetchingQuotes = true;
        },
        quotesFetchFinished(state: BuyFormState) {
            state.isFetchingQuotes = false;
        },
    },
    selectors: {
        selectIsOpen: (state: BuyFormState) => state.isOpen,
        selectIsFetchingQuotes: (state: BuyFormState) => state.isFetchingQuotes,
        selectAmount: (state: BuyFormState) => state.amount,
        selectAmountInput: (state: BuyFormState) => state.amountInput,
        selectAmountInCrypto: (state: BuyFormState) => state.amountInput !== 'fiat',
        selectCryptoId: (state: BuyFormState) =>
            state.cryptoId ?? getCryptoId(TRADING_DEFAULT_CRYPTO_CURRENCY),
    },
    // TEMPORARY(POC): clear on tab switch disabled so testers can verify the form restores from the
    // slice (simulates returning from confirm). Restore once the confirm flow is wired.
    // extraReducers: builder => {
    //     builder.addCase(tradingBuyActions.clearQuotesAndParams, (state: BuyFormState) => ({
    //         ...buyFormInitialState,
    //         isOpen: state.isOpen,
    //         isFetchingQuotes: state.isFetchingQuotes,
    //     }));
    // },
});

export const buyFormActions = buyFormSlice.actions;
export const buyFormReducer = buyFormSlice.reducer;
export const getBuyFormSelectors = buyFormSlice.getSelectors;
