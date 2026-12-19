import { type BuyTrade, type BuyTradeQuoteRequest, type CryptoId } from 'invity-api';

import { type DeviceRootState } from '@suite-common/device';
import { truncateCryptoAmount } from '@suite-common/formatters';
import { type NetworksRootState } from '@suite-common/networks';
import {
    type AccountsRootState,
    type FiatRatesRootState,
    type WalletSettingsRootState,
    selectAccountByKey,
    selectBaseCurrency,
    selectCurrentFiatRates,
    selectIsAmountInSats,
    selectIsBaseCurrencyInSats,
} from '@suite-common/wallet-core';
import { type TickerId } from '@suite-common/wallet-types';
import {
    asAmountSubunit,
    asAmountUnit,
    getDecimalsForBaseCurrency,
    getFiatRateKey,
    subunitsToUnits,
    unitsToSubunits,
} from '@suite-common/wallet-utils';
import { createWeakMapSelector } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { type BuyFormValidationContext, buyFormSchema } from './buyFormSchema';
import { type BuyFormRootState } from './buyFormSlice';
import { TRADING_DEFAULT_CRYPTO_CURRENCY } from '../../constants';
import { type BuyCatalog } from '../../queries/catalogs/useBuyCatalogQuery';
import { type TradingRootState } from '../../reducers/tradingCommonReducer';
import {
    type TradingFormAccountRootState,
    selectTradingBuyAmountLimits,
    selectTradingBuyOfferQuotes,
    selectTradingBuyPaymentMethods,
    selectTradingFormCryptoId,
} from '../../selectors/tradingSelectors';
import {
    cryptoIdToNetworkSymbol,
    cryptoIdToNetworkSymbolAndContractAddress,
    getCryptoId,
    getDefaultCountry,
    getDefaultCountrySubdivision,
    getNetworkDecimalsWithFallback,
    mapTestnetSymbol,
} from '../../utils';
import {
    getBaseCurrencyAmountFromCrypto,
    getCryptoAmountFromBaseCurrency,
} from '../../utils/baseCurrencyAmountUtils';
import { isCountrySubdivisionEmpty, toTradingCountryCode } from '../../utils/countryUtils';
import {
    getSupportedFiatCurrencyWithFallback,
    mapFiatCurrencyCodeToBaseCurrencyCode,
} from '../../utils/currencyUtils';
import { getPreferredBuyQuote } from '../../utils/offerProviderUtils';
import {
    getReceiveExtraField,
    getSelectedReceiveAccountKey,
} from '../../utils/receiveSelectionUtils';
import { type TradingAmountError } from '../../validation/tradingAmountValidation';
import { validateFormSchema } from '../../validation/validateFormSchema';

export type BuyFormAssetSelectorState = BuyFormRootState & TradingFormAccountRootState;

export type BuyFormSelectorState = BuyFormAssetSelectorState &
    TradingRootState &
    AccountsRootState &
    DeviceRootState &
    NetworksRootState &
    WalletSettingsRootState &
    FiatRatesRootState;

export type BuyFormBuyInfo = BuyCatalog['buyInfo'];

const createMemoizedSelector = createWeakMapSelector.withTypes<BuyFormSelectorState>();

const selectBuyForm = (state: BuyFormRootState) => state.tradingForms.buy;

export const selectBuyFormIsOpen = (state: BuyFormRootState) => selectBuyForm(state).isOpen;

export const selectBuyFormInstanceId = (state: BuyFormRootState) => selectBuyForm(state).instanceId;

export const selectBuyFormIsFetchingQuotes = (state: BuyFormRootState) =>
    selectBuyForm(state).isFetchingQuotes;

export const selectBuyFormDebouncedQuotesRequest = (state: BuyFormRootState) =>
    selectBuyForm(state).debouncedQuotesRequest;

export const selectBuyFormChosenPaymentMethod = (state: BuyFormRootState) =>
    selectBuyForm(state).paymentMethod;

export const selectBuyFormChosenProvider = (state: BuyFormRootState) =>
    selectBuyForm(state).provider;

const selectBuyFormTypedAmount = (state: BuyFormRootState) => selectBuyForm(state).amount;

export const selectBuyFormAmountInput = (state: BuyFormRootState) =>
    selectBuyForm(state).amountInput;

export const selectBuyFormAmountInCrypto = (state: BuyFormRootState) =>
    selectBuyFormAmountInput(state) !== 'fiat';

export const selectBuyFormCryptoId = (state: BuyFormAssetSelectorState) =>
    selectBuyForm(state).cryptoId ??
    selectTradingFormCryptoId(state, 'buy') ??
    getCryptoId(TRADING_DEFAULT_CRYPTO_CURRENCY);

export const selectBuyFormReceive = (state: BuyFormRootState) => selectBuyForm(state).receive;

export const selectBuyFormReceiveExtraField = (state: BuyFormRootState) =>
    getReceiveExtraField(selectBuyFormReceive(state));

export const selectSubmittedBuySelection = (state: BuyFormRootState) =>
    selectBuyForm(state).selection;

export const selectSubmittedBuyReceiveExtraField = (state: BuyFormRootState) =>
    getReceiveExtraField(selectSubmittedBuySelection(state)?.receive);

export const selectHasSelectedBuyQuote = (state: BuyFormRootState) =>
    !!selectSubmittedBuySelection(state);

const selectSelectedBuyReceive = (state: BuyFormRootState) => {
    const { isOpen, receive, selection } = selectBuyForm(state);

    return isOpen ? receive : selection?.receive;
};

export const selectSelectedBuyReceiveAccountKey = (state: BuyFormRootState) =>
    getSelectedReceiveAccountKey(selectSelectedBuyReceive(state));

export const selectSelectedBuyReceiveAccount = (state: BuyFormRootState & AccountsRootState) =>
    selectAccountByKey(state, selectSelectedBuyReceiveAccountKey(state)) ?? undefined;

export const selectSelectedBuyReceiveAddress = (state: BuyFormRootState) =>
    selectSelectedBuyReceive(state)?.address;

export const selectBuyFormNetworkSymbol = (state: BuyFormAssetSelectorState) =>
    cryptoIdToNetworkSymbol(selectBuyFormCryptoId(state));

export const selectBuyFormIsAssetAmountInSats = (state: BuyFormSelectorState, cryptoId: CryptoId) =>
    !!selectIsAmountInSats(state, cryptoIdToNetworkSymbol(cryptoId));

export const selectBuyFormIsAmountInSats = (state: BuyFormSelectorState) =>
    selectBuyFormIsAssetAmountInSats(state, selectBuyFormCryptoId(state));

export const selectBuyFormFiatCurrency = (state: BuyFormSelectorState) =>
    selectBuyForm(state).fiatCurrency ??
    getSupportedFiatCurrencyWithFallback(selectBaseCurrency(state));

export const selectBuyFormCountry = (
    state: BuyFormSelectorState,
    buyInfo: BuyFormBuyInfo | undefined,
) =>
    selectBuyForm(state).country ?? getDefaultCountry(toTradingCountryCode(buyInfo?.country)).value;

export const selectBuyFormCountrySubdivision = (
    state: BuyFormSelectorState,
    buyInfo: BuyFormBuyInfo | undefined,
) => {
    const { country, countrySubdivision } = selectBuyForm(state);

    return getDefaultCountrySubdivision(
        country ? countrySubdivision : buyInfo?.subdivision,
        selectBuyFormCountry(state, buyInfo),
    )?.value;
};

export const selectBuyFormPaymentMethod = (state: BuyFormSelectorState) => {
    const methods = selectTradingBuyPaymentMethods(state);
    const { paymentMethod } = selectBuyForm(state);

    return (methods.find(method => method.value === paymentMethod) ?? methods[0])?.value;
};

export const selectBuyFormOfferQuotes = (state: BuyFormSelectorState) =>
    selectTradingBuyOfferQuotes(state, selectBuyFormPaymentMethod(state));

const selectBuyFormNetworkSymbolAndContractAddress = createMemoizedSelector(
    [selectBuyFormCryptoId],
    cryptoIdToNetworkSymbolAndContractAddress,
);

export const selectBuyFormBaseCurrencyRateTicker = createMemoizedSelector(
    [selectBuyFormNetworkSymbolAndContractAddress],
    ({ networkSymbol, contractAddress }): TickerId | undefined =>
        networkSymbol
            ? { symbol: mapTestnetSymbol(networkSymbol), tokenAddress: contractAddress }
            : undefined,
);

const selectBuyFormBaseCurrencyConversion = createMemoizedSelector(
    [
        selectBuyFormNetworkSymbol,
        selectBuyFormBaseCurrencyRateTicker,
        selectBaseCurrency,
        selectBuyFormIsAmountInSats,
        selectIsBaseCurrencyInSats,
        selectCurrentFiatRates,
    ],
    (
        networkSymbol,
        ticker,
        baseCurrency,
        isAmountInSats,
        isBaseCurrencyInSats,
        currentFiatRates,
    ) =>
        networkSymbol && ticker
            ? {
                  rate: currentFiatRates?.[
                      getFiatRateKey(ticker.symbol, baseCurrency, ticker.tokenAddress)
                  ]?.rate,
                  symbol: networkSymbol,
                  baseCurrency,
                  decimals: getNetworkDecimalsWithFallback(networkSymbol),
                  isAmountInSats,
                  isBaseCurrencyInSats,
              }
            : undefined,
);

export const selectBuyFormAmount = createMemoizedSelector(
    [selectBuyFormTypedAmount, selectBuyFormAmountInput, selectBuyFormBaseCurrencyConversion],
    (amount, amountInput, conversion) => {
        if (amountInput !== 'base-currency') {
            return amount;
        }

        return conversion
            ? (getCryptoAmountFromBaseCurrency({ baseCurrencyAmount: amount, ...conversion }) ?? '')
            : '';
    },
);

export const selectSelectedBuyQuote = (state: BuyFormSelectorState): BuyTrade | undefined => {
    const { isOpen, selection, provider } = selectBuyForm(state);

    if (!isOpen) {
        return selection?.quote;
    }

    if (selectBuyFormAmount(state) === '') {
        return undefined;
    }

    return getPreferredBuyQuote(selectBuyFormOfferQuotes(state), provider);
};

export const selectSelectedBuyProviderId = (state: BuyFormSelectorState) =>
    selectSelectedBuyQuote(state)?.exchange;

export const selectBuyFormCanUseExternalAddress = (state: BuyFormSelectorState) =>
    !selectSelectedBuyQuote(state)?.tags?.includes('noExternalAddress');

const selectBuyFormFiatDecimals = (state: BuyFormSelectorState) =>
    getDecimalsForBaseCurrency({
        code: mapFiatCurrencyCodeToBaseCurrencyCode(selectBuyFormFiatCurrency(state)) ?? '',
        isInSats: false,
    });

const selectBuyFormCryptoDecimals = (state: BuyFormSelectorState) =>
    getNetworkDecimalsWithFallback(selectBuyFormNetworkSymbol(state));

export const selectBuyFormFiatAmount = (state: BuyFormSelectorState) => {
    if (!selectBuyFormAmountInCrypto(state)) {
        return selectBuyFormAmount(state);
    }

    const quoteFiatAmount = selectSelectedBuyQuote(state)?.fiatStringAmount;

    return quoteFiatAmount
        ? new BigNumber(quoteFiatAmount).toFixed(selectBuyFormFiatDecimals(state))
        : '';
};

export const selectBuyFormCryptoAmount = (state: BuyFormSelectorState) => {
    if (selectBuyFormAmountInCrypto(state)) {
        return selectBuyFormAmount(state);
    }

    const quoteCryptoAmount = selectSelectedBuyQuote(state)?.receiveStringAmount;

    if (!quoteCryptoAmount) {
        return '';
    }

    const decimals = selectBuyFormCryptoDecimals(state);
    const cryptoAmount = truncateCryptoAmount(new BigNumber(quoteCryptoAmount), decimals);

    return selectBuyFormIsAmountInSats(state)
        ? unitsToSubunits({ value: asAmountUnit(cryptoAmount), decimals }).toFixed()
        : cryptoAmount.toFixed();
};

export const selectBuyFormIsAmountLoading = (
    state: BuyFormSelectorState,
    side: 'fiat' | 'crypto',
) =>
    selectBuyFormIsFetchingQuotes(state) &&
    selectBuyFormAmountInCrypto(state) !== (side === 'crypto') &&
    selectBuyFormAmount(state) !== '';

export const selectBuyFormBaseCurrencyAmount = createMemoizedSelector(
    [
        selectBuyFormTypedAmount,
        selectBuyFormAmountInput,
        selectBuyFormCryptoAmount,
        selectBuyFormBaseCurrencyConversion,
    ],
    (amount, amountInput, cryptoAmount, conversion) => {
        if (amountInput === 'base-currency') {
            return amount;
        }

        return conversion
            ? (getBaseCurrencyAmountFromCrypto({ cryptoAmount, ...conversion }) ?? '')
            : '';
    },
);

export const selectBuyFormValidationContext = createMemoizedSelector(
    [
        selectBuyFormAmountInCrypto,
        selectTradingBuyAmountLimits,
        selectBuyFormFiatCurrency,
        selectBuyFormFiatDecimals,
        selectBuyFormCryptoDecimals,
        selectBuyFormIsAmountInSats,
    ],
    (
        amountInCrypto,
        amountLimits,
        fiatCurrency,
        fiatDecimals,
        cryptoDecimals,
        isAmountInSats,
    ): BuyFormValidationContext => ({
        amountInCrypto,
        amountLimits,
        fiatDecimals,
        fiatCurrencyLabel: fiatCurrency.toUpperCase(),
        cryptoDecimals,
        isAmountInSats,
    }),
);

export const selectBuyFormValidation = createMemoizedSelector(
    [selectBuyFormAmount, selectBuyFormValidationContext],
    (amount, context) => validateFormSchema(buyFormSchema, { amount }, context),
);

export const selectBuyFormAmountError = (
    state: BuyFormSelectorState,
): TradingAmountError | undefined => selectBuyFormValidation(state).errors.amount;

export const selectBuyFormIsSubdivisionMissing = (
    state: BuyFormSelectorState,
    buyInfo: BuyFormBuyInfo | undefined,
) =>
    isCountrySubdivisionEmpty(
        selectBuyFormCountry(state, buyInfo),
        selectBuyFormCountrySubdivision(state, buyInfo),
    );

export const selectBuyFormIsQuotesRequestAllowed = (
    state: BuyFormSelectorState,
    buyInfo: BuyFormBuyInfo | undefined,
) =>
    selectBuyFormIsOpen(state) &&
    parseFloat(selectBuyFormAmount(state)) > 0 &&
    !selectBuyFormAmountError(state) &&
    !selectBuyFormIsSubdivisionMissing(state, buyInfo);

export const selectBuyFormQuotesRequestKey = (
    state: BuyFormSelectorState,
    buyInfo: BuyFormBuyInfo | undefined,
    receiveAddress: string | undefined,
) => {
    if (!selectBuyFormIsQuotesRequestAllowed(state, buyInfo)) {
        return undefined;
    }

    return [
        selectBuyFormAmount(state),
        selectBuyFormAmountInCrypto(state),
        selectBuyFormFiatCurrency(state),
        selectBuyFormCryptoId(state),
        selectBuyFormCountry(state, buyInfo),
        selectBuyFormCountrySubdivision(state, buyInfo),
        receiveAddress,
    ].join('|');
};

export type SelectBuyFormQuotesRequestParams = {
    buyInfo: BuyFormBuyInfo | undefined;
    receiveAddress: string | undefined;
    receiveCurrency: CryptoId;
};

export const selectBuyFormQuotesRequest = (
    state: BuyFormSelectorState,
    { buyInfo, receiveAddress, receiveCurrency }: SelectBuyFormQuotesRequestParams,
): BuyTradeQuoteRequest | undefined => {
    if (!selectBuyFormIsQuotesRequestAllowed(state, buyInfo)) {
        return undefined;
    }

    const country = selectBuyFormCountry(state, buyInfo);
    const wantCrypto = selectBuyFormAmountInCrypto(state);
    const amount = selectBuyFormAmount(state);
    const requestAmount =
        wantCrypto && selectBuyFormIsAmountInSats(state)
            ? subunitsToUnits({
                  value: asAmountSubunit(new BigNumber(amount)),
                  decimals: selectBuyFormCryptoDecimals(state),
              }).toFixed()
            : amount;

    return {
        wantCrypto,
        ...(wantCrypto
            ? { cryptoStringAmount: requestAmount }
            : { fiatStringAmount: requestAmount }),
        fiatCurrency: selectBuyFormFiatCurrency(state).toUpperCase(),
        country: getDefaultCountry(country).value,
        subdivision: selectBuyFormCountrySubdivision(state, buyInfo),
        receiveCurrency,
        receiveAddress,
    };
};

export const selectBuyFormHasQuote = (state: BuyFormSelectorState) =>
    !!selectSelectedBuyQuote(state);

export const selectBuyFormIsQuoteReady = (
    state: BuyFormSelectorState,
    buyInfo: BuyFormBuyInfo | undefined,
) =>
    selectBuyFormIsQuotesRequestAllowed(state, buyInfo) &&
    !selectBuyFormIsFetchingQuotes(state) &&
    selectBuyFormHasQuote(state);

export const selectBuyFormHasNoOffer = (
    state: BuyFormSelectorState,
    buyInfo: BuyFormBuyInfo | undefined,
) =>
    selectBuyFormIsQuotesRequestAllowed(state, buyInfo) &&
    !selectBuyFormIsFetchingQuotes(state) &&
    !selectBuyFormHasQuote(state);
