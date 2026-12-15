import { type CryptoId } from 'invity-api';

import { type DeviceRootState } from '@suite-common/device';
import { truncateCryptoAmount } from '@suite-common/formatters';
import { type NetworksRootState } from '@suite-common/networks';
import {
    type AccountsRootState,
    type FiatRatesRootState,
    type WalletSettingsRootState,
    selectBaseCurrency,
    selectCurrentFiatRates,
    selectIsAmountInSats,
    selectIsBaseCurrencyInSats,
} from '@suite-common/wallet-core';
import { type TickerId } from '@suite-common/wallet-types';
import {
    asAmountUnit,
    getDecimalsForBaseCurrency,
    getFiatRateKey,
    unitsToSubunits,
} from '@suite-common/wallet-utils';
import { createWeakMapSelector } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { type BuyFormValidationContext, buyFormSchema } from './buyFormSchema';
import { type BuyFormRootState } from './buyFormSlice';
import { TRADING_DEFAULT_CRYPTO_CURRENCY } from '../../constants';
import { type TradingBuyCatalog } from '../../queries/catalogs/useTradingBuyCatalogQuery';
import { type TradingRootState } from '../../reducers/tradingCommonReducer';
import {
    type TradingFormAccountRootState,
    selectTradingBuyAmountLimits,
    selectTradingBuyOfferQuotes,
    selectTradingFormCryptoId,
    selectTradingSelectedPaymentMethodByType,
    selectTradingSelectedQuoteByFormValues,
} from '../../selectors/tradingSelectors';
import { type TradingBuyFormProps } from '../../types';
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
    buildTradingFiatOption,
    getSupportedFiatCurrencyWithFallback,
    mapFiatCurrencyCodeToBaseCurrencyCode,
} from '../../utils/currencyUtils';
import { getOfferedProvider } from '../../utils/offerProviderUtils';
import { getReceiveExtraField } from '../../utils/receiveSelectionUtils';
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

export type BuyFormBuyInfo = TradingBuyCatalog['buyInfo'];

const createMemoizedSelector = createWeakMapSelector.withTypes<BuyFormSelectorState>();

const selectBuyForm = (state: BuyFormRootState) => state.tradingForms.buy;

export const selectBuyFormIsOpen = (state: BuyFormRootState) => selectBuyForm(state).isOpen;

export const selectBuyFormIsFetchingQuotes = (state: BuyFormRootState) =>
    selectBuyForm(state).isFetchingQuotes;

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

    return country ? countrySubdivision : buyInfo?.subdivision;
};

export const selectBuyFormPaymentMethod = (state: BuyFormSelectorState) =>
    selectTradingSelectedPaymentMethodByType(state, 'buy', selectBuyForm(state).paymentMethod)
        ?.value;

export const selectBuyFormOfferQuotes = (state: BuyFormSelectorState) =>
    selectTradingBuyOfferQuotes(state, selectBuyFormPaymentMethod(state));

const selectBuyFormProvider = (state: BuyFormSelectorState) =>
    getOfferedProvider(selectBuyFormOfferQuotes(state), selectBuyForm(state).provider);

export const selectBuyFormQuote = (state: BuyFormSelectorState) =>
    selectTradingSelectedQuoteByFormValues(state, 'buy', {
        provider: selectBuyFormProvider(state),
        paymentMethod: selectBuyFormPaymentMethod(state),
    });

export const selectBuyFormCanUseExternalAddress = (state: BuyFormSelectorState) =>
    !selectBuyFormQuote(state)?.tags?.includes('noExternalAddress');

export const selectBuyFormReceiveExtraField = (state: BuyFormRootState) =>
    getReceiveExtraField(selectBuyFormReceive(state));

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

    const quoteFiatAmount = selectBuyFormQuote(state)?.fiatStringAmount;

    return quoteFiatAmount
        ? new BigNumber(quoteFiatAmount).toFixed(selectBuyFormFiatDecimals(state))
        : '';
};

export const selectBuyFormCryptoAmount = (state: BuyFormSelectorState) => {
    if (selectBuyFormAmountInCrypto(state)) {
        return selectBuyFormAmount(state);
    }

    const quoteCryptoAmount = selectBuyFormQuote(state)?.receiveStringAmount;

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

const selectBuyFormIsQuotesRequestAllowed = (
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

export type BuyFormQuotesDraft = Omit<TradingBuyFormProps, 'cryptoSelect'>;

export const selectBuyFormQuotesDraft = (
    state: BuyFormSelectorState,
    buyInfo: BuyFormBuyInfo | undefined,
    receiveAddress: string | undefined,
): BuyFormQuotesDraft | undefined => {
    if (!selectBuyFormIsQuotesRequestAllowed(state, buyInfo)) {
        return undefined;
    }

    const country = selectBuyFormCountry(state, buyInfo);

    return {
        fiatInput: selectBuyFormFiatAmount(state) || undefined,
        cryptoInput: selectBuyFormCryptoAmount(state) || undefined,
        amountInCrypto: selectBuyFormAmountInCrypto(state),
        currencySelect: buildTradingFiatOption(selectBuyFormFiatCurrency(state)),
        countrySelect: getDefaultCountry(country),
        countrySubdivisionSelect: getDefaultCountrySubdivision(
            selectBuyFormCountrySubdivision(state, buyInfo),
            country,
        ),
        receiveAddress,
    };
};

export const selectBuyFormHasQuote = (state: BuyFormSelectorState) => !!selectBuyFormQuote(state);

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
