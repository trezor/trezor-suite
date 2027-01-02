import { type PayloadAction, createSlice } from '@reduxjs/toolkit';
import { type BuyTradeQuoteRequest, type CryptoId, type FiatCurrencyCode } from 'invity-api';

import { type AccountKey } from '@suite-common/wallet-types';
import {
    asAmountSubunit,
    asAmountUnit,
    subunitsToUnits,
    unitsToSubunits,
} from '@suite-common/wallet-utils';
import { BigNumber } from '@trezor/utils';

import { TRADING_DEFAULT_PAYMENT_METHOD } from '../../constants';
import { type BuyQuote } from '../../queries/buy/buyQuote';
import { tradingBuyActions } from '../../reducers/buyReducer';
import {
    type TradingAmountInputSource,
    type TradingAmountLimitProps,
    type TradingCountryCode,
    type TradingPaymentMethodProps,
} from '../../types';
import { type ExternalReceiveChange, type ReceiveSelection } from '../../types/receiveSelection';

const sliceName = 'tradingForms/buy';

export type BuyFormAmountInput = Extract<
    TradingAmountInputSource,
    'fiat' | 'crypto' | 'base-currency'
>;

export type BuyFormState = {
    amount: string;
    amountInput: BuyFormAmountInput;
    fiatCurrency: FiatCurrencyCode | undefined;
    cryptoId: CryptoId | undefined;
    receive: ReceiveSelection | undefined;
    country: TradingCountryCode | undefined;
    countrySubdivision: string | undefined;
    paymentMethod: TradingPaymentMethodProps;
    provider: string | undefined;
    selection: BuyQuoteSelection | undefined;
    instanceId: number;
    isOpen: boolean;
    debouncedQuotesRequest: BuyFormDebouncedQuotesRequest | undefined;
    isDebouncingQuotes: boolean;
    amountLimits: TradingAmountLimitProps | undefined;
};

export type BuyFormDebouncedQuotesRequest = {
    request: BuyTradeQuoteRequest;
    receiveAccountKey: AccountKey | undefined;
};

export type BuyFormRootState = {
    tradingForms: { buy: BuyFormState };
};

export type BuyFormAmountChange = Pick<BuyFormState, 'amount' | 'amountInput'>;

export type BuyFormAmountUnitChange = {
    isAmountInSats: boolean;
    networkDecimals: number;
};

export type BuyFormAssetChange = {
    cryptoId: CryptoId;
    cryptoDecimals: number;
    amountUnitChange?: BuyFormAmountUnitChange;
};

export type BuyFormReceiveAccountChange = {
    accountKey: AccountKey;
};

export type BuyFormReceiveAccountAddressChange = {
    accountKey: AccountKey;
    address: string;
};

type ResolvedReceiveSelection = ReceiveSelection & { address: string };

export type BuyQuoteSelection = {
    quote: BuyQuote;
    receive: ResolvedReceiveSelection;
};

export type BuyFormFiatCurrencyChange = {
    fiatCurrency: FiatCurrencyCode;
};

export type BuyFormCountryChange = {
    country: TradingCountryCode;
};

export type BuyFormPaymentMethodChange = {
    paymentMethod: TradingPaymentMethodProps;
};

export type BuyFormProviderChange = {
    provider: string;
};

export type BuyFormCountrySubdivisionChange = {
    country: TradingCountryCode;
    countrySubdivision: string;
};

const buyFormInitialState: BuyFormState = {
    amount: '',
    amountInput: 'fiat',
    fiatCurrency: undefined,
    cryptoId: undefined,
    receive: undefined,
    country: undefined,
    countrySubdivision: undefined,
    paymentMethod: TRADING_DEFAULT_PAYMENT_METHOD,
    provider: undefined,
    selection: undefined,
    instanceId: 0,
    isOpen: false,
    debouncedQuotesRequest: undefined,
    isDebouncingQuotes: false,
    amountLimits: undefined,
};

const resetForm = (state: BuyFormState): BuyFormState => ({
    ...buyFormInitialState,
    instanceId: state.instanceId + 1,
    isOpen: state.isOpen,
    debouncedQuotesRequest: state.debouncedQuotesRequest,
    isDebouncingQuotes: state.isDebouncingQuotes,
});

const convertCryptoAmountUnit = (
    amount: BigNumber,
    { isAmountInSats, networkDecimals: decimals }: BuyFormAmountUnitChange,
): BigNumber =>
    isAmountInSats
        ? unitsToSubunits({ value: asAmountUnit(amount), decimals })
        : subunitsToUnits({ value: asAmountSubunit(amount), decimals });

const buyFormSlice = createSlice({
    name: sliceName,
    initialState: buyFormInitialState,
    reducers: {
        opened(state: BuyFormState) {
            state.instanceId += 1;
            state.isOpen = true;
            state.selection = undefined;
        },
        closed(state: BuyFormState) {
            state.isOpen = false;
        },
        amountChanged(state: BuyFormState, { payload }: PayloadAction<BuyFormAmountChange>) {
            state.amount = payload.amount;
            state.amountInput = payload.amountInput;
        },
        assetChanged(state: BuyFormState, { payload }: PayloadAction<BuyFormAssetChange>) {
            state.cryptoId = payload.cryptoId;
            state.receive = undefined;
            state.amountLimits = undefined;

            const cryptoAmount = new BigNumber(state.amount);

            if (state.amountInput === 'crypto' && !cryptoAmount.isNaN()) {
                const amount = payload.amountUnitChange
                    ? convertCryptoAmountUnit(cryptoAmount, payload.amountUnitChange)
                    : cryptoAmount;

                state.amount = amount
                    .decimalPlaces(payload.cryptoDecimals, BigNumber.ROUND_DOWN)
                    .toFixed();
            }
        },
        cryptoAmountUnitChanged(
            state: BuyFormState,
            { payload }: PayloadAction<BuyFormAmountUnitChange>,
        ) {
            const cryptoAmount = new BigNumber(state.amount);

            if (state.amountInput === 'crypto' && !cryptoAmount.isNaN()) {
                state.amount = convertCryptoAmountUnit(cryptoAmount, payload)
                    .decimalPlaces(
                        payload.isAmountInSats ? 0 : payload.networkDecimals,
                        BigNumber.ROUND_DOWN,
                    )
                    .toFixed();
            }
        },
        receiveAccountChanged(
            state: BuyFormState,
            { payload }: PayloadAction<BuyFormReceiveAccountChange>,
        ) {
            state.receive = { type: 'account', accountKey: payload.accountKey };
        },
        receiveAccountAddressChanged(
            state: BuyFormState,
            { payload }: PayloadAction<BuyFormReceiveAccountAddressChange>,
        ) {
            state.receive = { type: 'account', ...payload };
        },
        externalReceiveAddressChanged(
            state: BuyFormState,
            { payload }: PayloadAction<ExternalReceiveChange>,
        ) {
            state.receive = { type: 'external', ...payload };
        },
        fiatCurrencyChanged(
            state: BuyFormState,
            { payload }: PayloadAction<BuyFormFiatCurrencyChange>,
        ) {
            state.fiatCurrency = payload.fiatCurrency;
            state.amountLimits = undefined;
        },
        countryChanged(state: BuyFormState, { payload }: PayloadAction<BuyFormCountryChange>) {
            state.country = payload.country;
            state.countrySubdivision = undefined;
            state.amountLimits = undefined;
        },
        countrySubdivisionChanged(
            state: BuyFormState,
            { payload }: PayloadAction<BuyFormCountrySubdivisionChange>,
        ) {
            state.country = payload.country;
            state.countrySubdivision = payload.countrySubdivision;
            state.amountLimits = undefined;
        },
        paymentMethodChanged(
            state: BuyFormState,
            { payload }: PayloadAction<BuyFormPaymentMethodChange>,
        ) {
            state.paymentMethod = payload.paymentMethod;
            state.provider = undefined;
        },
        providerChanged(state: BuyFormState, { payload }: PayloadAction<BuyFormProviderChange>) {
            state.provider = payload.provider;
        },
        quoteSelected(state: BuyFormState, { payload }: PayloadAction<BuyQuoteSelection>) {
            state.selection = payload;
            state.isOpen = false;
        },
        quotesDebounceStarted(state: BuyFormState) {
            state.isDebouncingQuotes = true;
        },
        quotesRequestDebounced(
            state: BuyFormState,
            { payload }: PayloadAction<BuyFormDebouncedQuotesRequest | undefined>,
        ) {
            state.debouncedQuotesRequest = payload;
            state.isDebouncingQuotes = false;
        },
        amountLimitsChanged(
            state: BuyFormState,
            { payload }: PayloadAction<TradingAmountLimitProps | undefined>,
        ) {
            state.amountLimits = payload;
        },
    },
    extraReducers: builder => {
        builder.addCase(tradingBuyActions.clearQuotesAndParams, resetForm);
        builder.addCase(
            tradingBuyActions.setTradingAccountKey,
            (state: BuyFormState, { payload }) =>
                payload === undefined ? resetForm(state) : state,
        );
    },
});

export const buyFormActions = buyFormSlice.actions;
export const buyFormReducer = buyFormSlice.reducer;
