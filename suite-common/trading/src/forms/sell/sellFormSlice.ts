import { type PayloadAction, createSlice } from '@reduxjs/toolkit';
import { type CryptoId, type FiatCurrencyCode, type SellFiatTradeQuoteRequest } from 'invity-api';

import { type AccountKey } from '@suite-common/wallet-types';

import { TRADING_DEFAULT_PAYMENT_METHOD } from '../../constants';
import { tradingSellActions } from '../../reducers/sellReducer';
import {
    type TradingAmountInputSource,
    type TradingAmountLimitProps,
    type TradingCountryCode,
    type TradingFractionButton,
    type TradingPaymentMethodProps,
} from '../../types';
import {
    type CryptoInputUnit,
    convertCryptoInputForAsset,
    convertCryptoInputUnit,
} from '../../utils/cryptoInputUtils';

const sliceName = 'tradingForms/sell';

export type SellFormAmountInput = TradingAmountInputSource;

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
    fractionButton: TradingFractionButton | undefined;
    isMax: boolean;
    // TODO: mirrors the sell account key in wallet.trading to see an account change. Keep the
    // account only here once the confirm screen reads the rebuilt form (#36652).
    accountKey: AccountKey | undefined;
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

export type SellFormFractionChange = Pick<SellFormState, 'amount'> & {
    fractionButton: TradingFractionButton;
};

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
    fractionButton: undefined,
    isMax: false,
    accountKey: undefined,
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
    accountKey: state.accountKey,
    instanceId: state.instanceId + 1,
    isOpen: state.isOpen,
    debouncedQuotesRequest: state.debouncedQuotesRequest,
    isDebouncingQuotes: state.isDebouncingQuotes,
});

const isCryptoAmountInput = (amountInput: SellFormAmountInput) =>
    amountInput === 'crypto' || amountInput === 'fraction';

const sellFormSlice = createSlice({
    name: sliceName,
    initialState: sellFormInitialState,
    reducers: {
        opened(state: SellFormState) {
            state.instanceId += 1;
            state.isOpen = true;
            state.fractionButton = undefined;
        },
        closed(state: SellFormState) {
            state.isOpen = false;
        },
        amountChanged(state: SellFormState, { payload }: PayloadAction<SellFormAmountChange>) {
            state.amount = payload.amount;
            state.amountInput = payload.amountInput;
            state.fractionButton = undefined;
            state.isMax = false;
        },
        fractionApplied(state: SellFormState, { payload }: PayloadAction<SellFormFractionChange>) {
            state.amount = payload.amount;
            state.amountInput = 'fraction';
            state.fractionButton = payload.fractionButton;
            state.isMax = payload.fractionButton === 'max';
        },
        maxAmountComposed(
            state: SellFormState,
            { payload }: PayloadAction<Pick<SellFormState, 'amount'>>,
        ) {
            state.amount = payload.amount;
        },
        assetChanged(state: SellFormState, { payload }: PayloadAction<SellFormAssetChange>) {
            state.accountKey = payload.accountKey;
            state.asset = { accountKey: payload.accountKey, cryptoId: payload.cryptoId };
            state.amountLimits = undefined;
            state.isMax = false;

            if (isCryptoAmountInput(state.amountInput)) {
                state.amount = convertCryptoInputForAsset(state.amount, payload);
            }
        },
        cryptoAmountUnitChanged(state: SellFormState, { payload }: PayloadAction<CryptoInputUnit>) {
            if (isCryptoAmountInput(state.amountInput)) {
                state.amount = convertCryptoInputUnit(state.amount, payload);
            }
        },
        fiatCurrencyChanged(
            state: SellFormState,
            { payload }: PayloadAction<SellFormFiatCurrencyChange>,
        ) {
            state.fiatCurrency = payload.fiatCurrency;
            state.amountLimits = undefined;
            state.fractionButton = undefined;
            state.isMax = false;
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
                const hasAccountChanged =
                    state.accountKey !== undefined && state.accountKey !== payload;

                if (payload === undefined || hasAccountChanged) {
                    return { ...resetForm(state), accountKey: payload };
                }

                state.accountKey = payload;
                state.amountLimits = undefined;
            },
        );
    },
});

export const sellFormActions = sellFormSlice.actions;
export const sellFormReducer = sellFormSlice.reducer;
