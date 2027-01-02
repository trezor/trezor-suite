import { type PayloadAction, createSlice } from '@reduxjs/toolkit';
import { type CryptoId, type FiatCurrencyCode, type SellFiatTradeQuoteRequest } from 'invity-api';

import { type AccountKey } from '@suite-common/wallet-types';

import { TRADING_DEFAULT_PAYMENT_METHOD } from '../../constants';
import { tradingSellActions } from '../../reducers/sellReducer';
import {
    type TradingAmountLimitProps,
    type TradingAmountType,
    type TradingCountryCode,
    type TradingPaymentMethodProps,
} from '../../types';
import {
    type CryptoInputUnit,
    convertCryptoInputForAsset,
    convertCryptoInputUnit,
} from '../../utils/cryptoInputUtils';

const sliceName = 'tradingForms/sell';

export type SellFormAmountInput = TradingAmountType | 'base-currency';

export type SellFormDebouncedQuotesRequest = {
    request: SellFiatTradeQuoteRequest;
    accountKey: AccountKey;
};

export type SellFormAsset = {
    accountKey: AccountKey;
    cryptoId: CryptoId;
};

export type SellFormState = {
    amount: string;
    amountInput: SellFormAmountInput;
    asset: SellFormAsset | undefined;
    fiatCurrency: FiatCurrencyCode | undefined;
    country: TradingCountryCode | undefined;
    countrySubdivision: string | undefined;
    paymentMethod: TradingPaymentMethodProps;
    provider: string | undefined;
    instanceId: number;
    isOpen: boolean;
    debouncedQuotesRequest: SellFormDebouncedQuotesRequest | undefined;
    isDebouncingQuotes: boolean;
    amountLimits: TradingAmountLimitProps | undefined;
};

export type SellFormRootState = {
    tradingForms: { sell: SellFormState };
};

export type SellFormAmountChange = Pick<SellFormState, 'amount' | 'amountInput'>;

export type SellFormAssetChange = SellFormAsset & {
    cryptoDecimals: number;
    amountUnitChange?: CryptoInputUnit;
};

export type SellFormFiatCurrencyChange = {
    fiatCurrency: FiatCurrencyCode;
};

export type SellFormCountryChange = {
    country: TradingCountryCode;
};

export type SellFormCountrySubdivisionChange = {
    country: TradingCountryCode;
    countrySubdivision: string;
};

export type SellFormPaymentMethodChange = {
    paymentMethod: TradingPaymentMethodProps;
};

export type SellFormProviderChange = {
    provider: string;
};

const sellFormInitialState: SellFormState = {
    amount: '',
    amountInput: 'crypto',
    asset: undefined,
    fiatCurrency: undefined,
    country: undefined,
    countrySubdivision: undefined,
    paymentMethod: TRADING_DEFAULT_PAYMENT_METHOD,
    provider: undefined,
    instanceId: 0,
    isOpen: false,
    debouncedQuotesRequest: undefined,
    isDebouncingQuotes: false,
    amountLimits: undefined,
};

const resetForm = (state: SellFormState): SellFormState => ({
    ...sellFormInitialState,
    instanceId: state.instanceId + 1,
    isOpen: state.isOpen,
    debouncedQuotesRequest: state.debouncedQuotesRequest,
    isDebouncingQuotes: state.isDebouncingQuotes,
});

const sellFormSlice = createSlice({
    name: sliceName,
    initialState: sellFormInitialState,
    reducers: {
        opened(state: SellFormState) {
            state.instanceId += 1;
            state.isOpen = true;
        },
        closed(state: SellFormState) {
            state.isOpen = false;
        },
        amountChanged(state: SellFormState, { payload }: PayloadAction<SellFormAmountChange>) {
            state.amount = payload.amount;
            state.amountInput = payload.amountInput;
        },
        assetChanged(state: SellFormState, { payload }: PayloadAction<SellFormAssetChange>) {
            state.asset = { accountKey: payload.accountKey, cryptoId: payload.cryptoId };
            state.amountLimits = undefined;

            if (state.amountInput === 'crypto') {
                state.amount = convertCryptoInputForAsset(state.amount, payload);
            }
        },
        cryptoAmountUnitChanged(state: SellFormState, { payload }: PayloadAction<CryptoInputUnit>) {
            if (state.amountInput === 'crypto') {
                state.amount = convertCryptoInputUnit(state.amount, payload);
            }
        },
        fiatCurrencyChanged(
            state: SellFormState,
            { payload }: PayloadAction<SellFormFiatCurrencyChange>,
        ) {
            state.fiatCurrency = payload.fiatCurrency;
            state.amountLimits = undefined;
        },
        countryChanged(state: SellFormState, { payload }: PayloadAction<SellFormCountryChange>) {
            state.country = payload.country;
            state.countrySubdivision = undefined;
            state.amountLimits = undefined;
        },
        countrySubdivisionChanged(
            state: SellFormState,
            { payload }: PayloadAction<SellFormCountrySubdivisionChange>,
        ) {
            state.country = payload.country;
            state.countrySubdivision = payload.countrySubdivision;
            state.amountLimits = undefined;
        },
        paymentMethodChanged(
            state: SellFormState,
            { payload }: PayloadAction<SellFormPaymentMethodChange>,
        ) {
            state.paymentMethod = payload.paymentMethod;
            state.provider = undefined;
        },
        providerChanged(state: SellFormState, { payload }: PayloadAction<SellFormProviderChange>) {
            state.provider = payload.provider;
        },
        quotesDebounceStarted(state: SellFormState) {
            state.isDebouncingQuotes = true;
        },
        quotesRequestDebounced(
            state: SellFormState,
            { payload }: PayloadAction<SellFormDebouncedQuotesRequest | undefined>,
        ) {
            state.debouncedQuotesRequest = payload;
            state.isDebouncingQuotes = false;
        },
        amountLimitsChanged(
            state: SellFormState,
            { payload }: PayloadAction<TradingAmountLimitProps | undefined>,
        ) {
            state.amountLimits = payload;
        },
    },
    extraReducers: builder => {
        builder.addCase(tradingSellActions.clearQuotesAndParams, resetForm);
        builder.addCase(
            tradingSellActions.setTradingAccountKey,
            (state: SellFormState, { payload }) => {
                if (payload === undefined) {
                    return resetForm(state);
                }

                state.amountLimits = undefined;
            },
        );
    },
});

export const sellFormActions = sellFormSlice.actions;
export const sellFormReducer = sellFormSlice.reducer;
