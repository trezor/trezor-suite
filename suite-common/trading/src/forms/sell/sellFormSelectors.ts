import { type SellFiatTradeQuoteRequest } from 'invity-api';

import { truncateCryptoAmount } from '@suite-common/formatters';
import {
    type FeesRootState,
    type FiatRatesRootState,
    type WalletSettingsRootState,
    selectBaseCurrency,
    selectConvertedNetworkFeeInfo,
    selectCurrentFiatRates,
    selectIsAmountInSats,
    selectIsBaseCurrencyInSats,
    selectIsNetworkReserveEnabled,
} from '@suite-common/wallet-core';
import { findToken, getDecimalsForBaseCurrency } from '@suite-common/wallet-utils';
import { createWeakMapSelector } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { type SellFormFeeEstimate } from './sellFormComposeUtils';
import { type SellFormValidationContext, sellFormSchema } from './sellFormSchema';
import { type SellFormRootState } from './sellFormSlice';
import { TRADING_DEFAULT_SELL_FLOWS } from '../../constants';
import { type TradingSellCatalog } from '../../queries/catalogs/useTradingSellCatalogQuery';
import { type SellQuote } from '../../queries/sell/sellQuote';
import {
    type TradingFormAccountRootState,
    selectTradingFormAccount,
    selectTradingFormCryptoId,
} from '../../selectors/tradingSelectors';
import { type TradingAmountType } from '../../types';
import {
    cryptoIdToNetworkSymbolAndContractAddress,
    getNetworkDecimalsWithFallback,
} from '../../utils';
import {
    getBaseCurrencyConversion,
    getBaseCurrencyRateTicker,
    getTradingFormAmount,
    getTradingFormBaseCurrencyAmount,
} from '../../utils/baseCurrencyAmountUtils';
import {
    getTradingFormCountry,
    getTradingFormCountrySubdivision,
    isCountrySubdivisionEmpty,
} from '../../utils/countryUtils';
import { cryptoInputToUnits, unitsToCryptoInput } from '../../utils/cryptoInputUtils';
import {
    getSupportedFiatCurrencyWithFallback,
    mapFiatCurrencyCodeToBaseCurrencyCode,
} from '../../utils/currencyUtils';
import {
    type TradingAmountError,
    isTradingAmountErrorBlockingQuotes,
    validateTradingAmountBalance,
} from '../../validation/tradingAmountValidation';
import { validateFormSchema } from '../../validation/validateFormSchema';

export type SellFormSelectorState = SellFormRootState &
    TradingFormAccountRootState &
    WalletSettingsRootState &
    FiatRatesRootState;

export type SellFormComposeSelectorState = SellFormSelectorState & FeesRootState;

const createMemoizedSelector = createWeakMapSelector.withTypes<SellFormSelectorState>();
const createMemoizedComposeSelector =
    createWeakMapSelector.withTypes<SellFormComposeSelectorState>();

const selectSellForm = (state: SellFormRootState) => state.tradingForms.sell;

const selectSellFormAmountLimits = (state: SellFormRootState) => selectSellForm(state).amountLimits;

export const selectSellFormIsOpen = (state: SellFormRootState) => selectSellForm(state).isOpen;

export const selectSellFormInstanceId = (state: SellFormRootState) =>
    selectSellForm(state).instanceId;

export const selectSellFormDebouncedQuotesRequest = (state: SellFormRootState) =>
    selectSellForm(state).debouncedQuotesRequest;

export const selectSellFormIsDebouncingQuotes = (state: SellFormRootState) =>
    selectSellForm(state).isDebouncingQuotes;

export const selectSellFormChosenPaymentMethod = (state: SellFormRootState) =>
    selectSellForm(state).paymentMethod;

export const selectSellFormChosenProvider = (state: SellFormRootState) =>
    selectSellForm(state).provider;

const selectSellFormTypedAmount = (state: SellFormRootState) => selectSellForm(state).amount;

export const selectSellFormAmountInput = (state: SellFormRootState) =>
    selectSellForm(state).amountInput;

export const selectSellFormAmountInCrypto = (state: SellFormRootState) =>
    selectSellFormAmountInput(state) !== 'fiat';

export const selectSellFormAccount = (state: SellFormSelectorState) =>
    selectTradingFormAccount(state, 'sell');

export const selectSellFormCryptoId = (state: SellFormSelectorState) => {
    const { asset } = selectSellForm(state);

    return asset && asset.accountKey === selectSellFormAccount(state)?.key
        ? asset.cryptoId
        : selectTradingFormCryptoId(state, 'sell');
};

export const selectSellFormNetworkSymbolAndContractAddress = createMemoizedSelector(
    [selectSellFormCryptoId],
    cryptoIdToNetworkSymbolAndContractAddress,
);

export const selectSellFormNetworkSymbol = (state: SellFormSelectorState) =>
    selectSellFormNetworkSymbolAndContractAddress(state).networkSymbol;

export const selectSellFormIsAmountInSats = (state: SellFormSelectorState) =>
    !!selectIsAmountInSats(state, selectSellFormNetworkSymbol(state));

const selectSellFormContractAddress = (state: SellFormSelectorState) =>
    selectSellFormNetworkSymbolAndContractAddress(state).contractAddress;

const selectSellFormToken = createMemoizedSelector(
    [selectSellFormAccount, selectSellFormContractAddress],
    (account, contractAddress) => findToken(account?.tokens, contractAddress),
);

export const selectSellFormTokenDecimals = (state: SellFormSelectorState) =>
    selectSellFormToken(state)?.decimals;

export const selectSellFormBalance = (state: SellFormSelectorState) =>
    selectSellFormContractAddress(state)
        ? selectSellFormToken(state)?.balance
        : selectSellFormAccount(state)?.formattedBalance;

export const selectSellFormFiatCurrency = (state: SellFormSelectorState) =>
    selectSellForm(state).fiatCurrency ??
    getSupportedFiatCurrencyWithFallback(selectBaseCurrency(state));

export const selectSellFormCountry = (
    state: SellFormSelectorState,
    sellCatalog: TradingSellCatalog | undefined,
) =>
    getTradingFormCountry({
        country: selectSellForm(state).country,
        catalogCountry: sellCatalog?.country,
    });

export const selectSellFormCountrySubdivision = (
    state: SellFormSelectorState,
    sellCatalog: TradingSellCatalog | undefined,
) => {
    const { country, countrySubdivision } = selectSellForm(state);

    return getTradingFormCountrySubdivision({
        country,
        countrySubdivision,
        catalogCountry: sellCatalog?.country,
        catalogCountrySubdivision: sellCatalog?.countrySubdivision,
    });
};

const selectSellFormFiatDecimals = (state: SellFormSelectorState) =>
    getDecimalsForBaseCurrency({
        code: mapFiatCurrencyCodeToBaseCurrencyCode(selectSellFormFiatCurrency(state)) ?? '',
        isInSats: false,
    });

const selectSellFormCryptoDecimals = (state: SellFormSelectorState) =>
    selectSellFormTokenDecimals(state) ??
    getNetworkDecimalsWithFallback(selectSellFormNetworkSymbol(state));

export const selectSellFormBaseCurrencyRateTicker = createMemoizedSelector(
    [selectSellFormNetworkSymbolAndContractAddress],
    getBaseCurrencyRateTicker,
);

const selectSellFormBaseCurrencyConversion = createMemoizedSelector(
    [
        selectSellFormNetworkSymbol,
        selectSellFormBaseCurrencyRateTicker,
        selectBaseCurrency,
        selectSellFormCryptoDecimals,
        selectSellFormIsAmountInSats,
        selectIsBaseCurrencyInSats,
        selectCurrentFiatRates,
    ],
    (
        networkSymbol,
        ticker,
        baseCurrency,
        decimals,
        isAmountInSats,
        isBaseCurrencyInSats,
        currentFiatRates,
    ) =>
        getBaseCurrencyConversion({
            networkSymbol,
            ticker,
            baseCurrency,
            decimals,
            isAmountInSats,
            isBaseCurrencyInSats,
            currentFiatRates,
        }),
);

export const selectSellFormAmount = createMemoizedSelector(
    [selectSellFormTypedAmount, selectSellFormAmountInput, selectSellFormBaseCurrencyConversion],
    (amount, amountInput, conversion) => getTradingFormAmount({ amount, amountInput, conversion }),
);

export const selectSellFormFiatAmount = (
    state: SellFormSelectorState,
    quote: SellQuote | undefined,
) => {
    if (!selectSellFormAmountInCrypto(state)) {
        return selectSellFormAmount(state);
    }

    const quoteFiatAmount = quote?.fiatAmount;

    return quoteFiatAmount
        ? new BigNumber(quoteFiatAmount).toFixed(selectSellFormFiatDecimals(state))
        : '';
};

export const selectSellFormCryptoAmount = (
    state: SellFormSelectorState,
    quote: SellQuote | undefined,
) => {
    if (selectSellFormAmountInCrypto(state)) {
        return selectSellFormAmount(state);
    }

    const quoteCryptoAmount = quote?.cryptoAmount;

    if (!quoteCryptoAmount) {
        return '';
    }

    const decimals = selectSellFormCryptoDecimals(state);

    return unitsToCryptoInput({
        value: truncateCryptoAmount(new BigNumber(quoteCryptoAmount), decimals).toFixed(),
        isAmountInSats: selectSellFormIsAmountInSats(state),
        decimals,
    });
};

export const selectSellFormIsAmountFromQuote = (
    state: SellFormSelectorState,
    side: TradingAmountType,
) =>
    selectSellFormAmountInCrypto(state) !== (side === 'crypto') &&
    selectSellFormAmount(state) !== '';

export const selectSellFormBaseCurrencyAmount = createMemoizedSelector(
    [
        selectSellFormTypedAmount,
        selectSellFormAmountInput,
        (state: SellFormSelectorState, quote: SellQuote | undefined) =>
            selectSellFormCryptoAmount(state, quote),
        selectSellFormBaseCurrencyConversion,
    ],
    (amount, amountInput, cryptoAmount, conversion) =>
        getTradingFormBaseCurrencyAmount({ amount, amountInput, cryptoAmount, conversion }),
);

export const selectSellFormValidationContext = createMemoizedSelector(
    [
        selectSellFormAmountInCrypto,
        selectSellFormAmountLimits,
        selectSellFormFiatDecimals,
        selectSellFormCryptoDecimals,
        selectSellFormIsAmountInSats,
        selectSellFormAccount,
        selectSellFormContractAddress,
        selectIsNetworkReserveEnabled,
    ],
    (
        amountInCrypto,
        amountLimits,
        fiatDecimals,
        cryptoDecimals,
        isAmountInSats,
        account,
        contractAddress,
        isNetworkReserveEnabled,
    ): SellFormValidationContext => ({
        amountInCrypto,
        amountLimits,
        fiatDecimals,
        cryptoDecimals,
        isAmountInSats,
        account,
        contractAddress,
        isNetworkReserveEnabled,
    }),
);

export const selectSellFormValidation = createMemoizedSelector(
    [selectSellFormAmount, selectSellFormValidationContext],
    (amount, context) => validateFormSchema(sellFormSchema, { amount }, context),
);

export const selectSellFormAmountError = (
    state: SellFormSelectorState,
): TradingAmountError | undefined => selectSellFormValidation(state).errors.amount;

export const selectSellFormQuoteBalanceError = createMemoizedSelector(
    [selectSellFormCryptoAmount, selectSellFormValidationContext],
    validateTradingAmountBalance,
);

export const selectSellFormIsSubdivisionMissing = (
    state: SellFormSelectorState,
    sellCatalog: TradingSellCatalog | undefined,
) =>
    isCountrySubdivisionEmpty(
        selectSellFormCountry(state, sellCatalog),
        selectSellFormCountrySubdivision(state, sellCatalog),
    );

const selectSellFormIsQuotesRequestAllowed = (
    state: SellFormSelectorState,
    sellCatalog: TradingSellCatalog | undefined,
) =>
    selectSellFormIsOpen(state) &&
    !!selectSellFormAccount(state) &&
    parseFloat(selectSellFormAmount(state)) > 0 &&
    !isTradingAmountErrorBlockingQuotes(selectSellFormAmountError(state)) &&
    !selectSellFormIsSubdivisionMissing(state, sellCatalog);

const selectSellFormRequestAmount = (state: SellFormSelectorState) =>
    cryptoInputToUnits({
        value: selectSellFormAmount(state),
        isAmountInSats: selectSellFormAmountInCrypto(state) && selectSellFormIsAmountInSats(state),
        decimals: selectSellFormCryptoDecimals(state),
    });

export const selectSellFormQuotesRequestKey = (
    state: SellFormSelectorState,
    sellCatalog: TradingSellCatalog | undefined,
) => {
    if (!selectSellFormIsQuotesRequestAllowed(state, sellCatalog)) {
        return undefined;
    }

    return [
        selectSellFormRequestAmount(state),
        selectSellFormAmountInCrypto(state),
        selectSellFormFiatCurrency(state),
        selectSellFormCryptoId(state),
        selectSellFormAccount(state)?.key,
        selectSellFormCountry(state, sellCatalog),
        selectSellFormCountrySubdivision(state, sellCatalog),
    ].join('|');
};

export const selectSellFormQuotesRequest = (
    state: SellFormSelectorState,
    sellCatalog: TradingSellCatalog | undefined,
): SellFiatTradeQuoteRequest | undefined => {
    const cryptoCurrency = selectSellFormCryptoId(state);

    if (!cryptoCurrency || !selectSellFormIsQuotesRequestAllowed(state, sellCatalog)) {
        return undefined;
    }

    const amountInCrypto = selectSellFormAmountInCrypto(state);
    const amount = selectSellFormRequestAmount(state);

    return {
        amountInCrypto,
        ...(amountInCrypto ? { cryptoStringAmount: amount } : { fiatStringAmount: amount }),
        cryptoCurrency,
        fiatCurrency: selectSellFormFiatCurrency(state).toUpperCase(),
        country: selectSellFormCountry(state, sellCatalog),
        subdivision: selectSellFormCountrySubdivision(state, sellCatalog),
        flows: TRADING_DEFAULT_SELL_FLOWS,
    };
};

export const selectSellFormComposeAmount = (
    state: SellFormSelectorState,
    quote: SellQuote | undefined,
) => {
    if (!selectSellFormAmountInCrypto(state)) {
        return selectSellFormCryptoAmount(state, quote);
    }

    const cryptoStringAmount =
        selectSellFormDebouncedQuotesRequest(state)?.request.cryptoStringAmount;

    if (!cryptoStringAmount) {
        return '';
    }

    return unitsToCryptoInput({
        value: cryptoStringAmount,
        isAmountInSats: selectSellFormIsAmountInSats(state),
        decimals: selectSellFormCryptoDecimals(state),
    });
};

const selectSellFormIsDebouncedQuotesRequestCurrent = (state: SellFormSelectorState) => {
    const debouncedQuotesRequest = selectSellFormDebouncedQuotesRequest(state);

    return (
        !!debouncedQuotesRequest &&
        debouncedQuotesRequest.accountKey === selectSellFormAccount(state)?.key &&
        debouncedQuotesRequest.request.cryptoCurrency === selectSellFormCryptoId(state)
    );
};

const selectSellFormComposeAmountError = (
    state: SellFormSelectorState,
    quote: SellQuote | undefined,
) =>
    selectSellFormAmountError(state) ??
    (selectSellFormAmountInCrypto(state)
        ? undefined
        : selectSellFormQuoteBalanceError(state, quote));

const selectSellFormFeeInfo = (state: SellFormComposeSelectorState) =>
    selectConvertedNetworkFeeInfo(state, selectSellFormAccount(state)?.symbol);

const selectSellFormFeeLevelsKey = createMemoizedComposeSelector(
    [selectSellFormFeeInfo],
    feeInfo => (feeInfo ? JSON.stringify(feeInfo.levels) : undefined),
);

export const selectSellFormComposeInputs = (
    state: SellFormComposeSelectorState,
    quote: SellQuote | undefined,
    feeEstimate: SellFormFeeEstimate,
    quotesUpdatedAt: number,
) => {
    if (
        selectSellFormIsDebouncingQuotes(state) ||
        !selectSellFormIsDebouncedQuotesRequestCurrent(state)
    ) {
        return undefined;
    }

    const account = selectSellFormAccount(state);
    const feeInfo = selectSellFormFeeInfo(state);
    const amount = selectSellFormComposeAmount(state, quote);

    if (
        !account ||
        !amount ||
        !feeInfo ||
        feeEstimate.accountKey !== account.key ||
        selectSellFormComposeAmountError(state, quote)
    ) {
        return undefined;
    }

    const isNetworkReserveEnabled = selectIsNetworkReserveEnabled(state);
    const key = [
        amount,
        account.key,
        selectSellFormCryptoId(state),
        account.availableBalance,
        selectSellFormToken(state)?.balance,
        selectSellFormFeeLevelsKey(state),
        feeInfo.blockHeight,
        feeEstimate.address,
        feeEstimate.recipient,
        selectSellFormIsAmountInSats(state),
        isNetworkReserveEnabled,
        selectSellFormAmountInCrypto(state) ? quotesUpdatedAt : undefined,
    ].join('|');

    return {
        key,
        account,
        feeInfo,
        feeEstimate,
        amount,
        contractAddress: selectSellFormContractAddress(state),
        isNetworkReserveEnabled,
    };
};
