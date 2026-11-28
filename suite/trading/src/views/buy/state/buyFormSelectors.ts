import { type DebugRootState, selectIsDebugModeActive } from '@suite/debug';
import { type DeviceRootState, selectSelectedDevice } from '@suite-common/device';
import { truncateCryptoAmount } from '@suite-common/formatters';
import {
    type NetworksRootState,
    selectNetworkConfigs,
    selectSupportedNetworkSymbols,
} from '@suite-common/networks';
import {
    type TradingAmountError,
    type TradingBuyFormProps,
    type TradingRootState,
    buildTradingFiatOption,
    createAssetOption,
    cryptoIdToNetworkSymbol,
    getBaseCurrencyAmountFromCrypto,
    getCryptoAmountFromBaseCurrency,
    getDefaultCountry,
    getDefaultCountrySubdivision,
    getNetworkDecimalsWithFallback,
    getSupportedFiatCurrencyWithFallback,
    isCountrySubdivisionEmpty,
    mapFiatCurrencyCodeToBaseCurrencyCode,
    mapTestnetSymbol,
    selectTradingBuyAmountLimits,
    selectTradingBuyInfo,
    selectTradingCoins,
    selectTradingInfo,
    selectTradingSelectedPaymentMethodByType,
    selectTradingSelectedQuoteByFormValues,
    toTradingCountryCode,
} from '@suite-common/trading';
import { getNetwork } from '@suite-common/wallet-config';
import {
    type AccountsRootState,
    type FiatRatesRootState,
    type WalletSettingsRootState,
    selectAccounts,
    selectBaseCurrency,
    selectCurrentFiatRates,
    selectIsBaseCurrencyInSats,
} from '@suite-common/wallet-core';
import { type TickerId } from '@suite-common/wallet-types';
import {
    filterReceiveAccounts,
    getDecimalsForBaseCurrency,
    getFiatRateKey,
} from '@suite-common/wallet-utils';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { type BuyFormValidationContext, buyFormSchema } from './buyFormSchema';
import { type BuyFormRootState, getBuyFormSelectors } from './buyFormSlice';
import { validateFormSchema } from './validateFormSchema';

export type BuyFormSelectorState = BuyFormRootState &
    TradingRootState &
    AccountsRootState &
    DeviceRootState &
    DebugRootState &
    NetworksRootState &
    WalletSettingsRootState &
    FiatRatesRootState;

const createMemoizedSelector = createWeakMapSelector.withTypes<BuyFormSelectorState>();

const selectBuyForm = (state: BuyFormRootState) => state.tradingForms.buy;

const buyFormSelectors = getBuyFormSelectors(selectBuyForm);

export const selectBuyFormIsOpen = buyFormSelectors.selectIsOpen;
export const selectBuyFormIsFetchingQuotes = buyFormSelectors.selectIsFetchingQuotes;
export const selectBuyFormAmountInCrypto = buyFormSelectors.selectAmountInCrypto;
export const selectBuyFormCryptoId = buyFormSelectors.selectCryptoId;

export const selectBuyFormFiatCurrency = (state: BuyFormSelectorState) =>
    selectBuyForm(state).fiatCurrency ??
    getSupportedFiatCurrencyWithFallback(selectBaseCurrency(state));

export const selectBuyFormCountry = (state: BuyFormSelectorState) =>
    selectBuyForm(state).country ??
    getDefaultCountry(toTradingCountryCode(selectTradingBuyInfo(state)?.buyInfo.country)).value;

export const selectBuyFormCountrySubdivision = (state: BuyFormSelectorState) => {
    const { country, countrySubdivision } = selectBuyForm(state);

    return country ? countrySubdivision : selectTradingBuyInfo(state)?.buyInfo.subdivision;
};

export const selectBuyFormPaymentMethod = (state: BuyFormSelectorState) =>
    selectTradingSelectedPaymentMethodByType(state, 'buy', selectBuyForm(state).paymentMethod)
        ?.value;

export const selectBuyFormQuote = (state: BuyFormSelectorState) =>
    selectTradingSelectedQuoteByFormValues(state, 'buy', {
        paymentMethod: selectBuyFormPaymentMethod(state),
    });

export const selectBuyFormAsset = createMemoizedSelector(
    [
        selectBuyFormCryptoId,
        selectTradingCoins,
        state => selectTradingInfo(state).platforms,
        selectNetworkConfigs,
    ],
    (cryptoId, coins, platforms, networkConfigs) => {
        const coinInfo = coins?.[cryptoId];

        if (!coinInfo) {
            return undefined;
        }

        return (
            createAssetOption({
                cryptoId,
                coinInfo,
                platformInfo: platforms?.[cryptoId],
                networkConfigs,
            }) ?? undefined
        );
    },
);

// TEMPORARY(copy): packages/suite/src/components/suite/layouts/SuiteLayout/PageHeader/GlobalSendReceive/selectReceiveAccountsByNetworkSymbol.ts → @suite/trading
// TODO: @suite/debug is desktop-only; inject it per platform when the state moves to suite-common.
export const selectBuyFormReceiveAccounts = createMemoizedSelector(
    [
        selectAccounts,
        selectSupportedNetworkSymbols,
        state => selectSelectedDevice(state)?.state?.staticSessionId,
        selectIsDebugModeActive,
        state => cryptoIdToNetworkSymbol(selectBuyFormCryptoId(state)),
    ],
    (accounts, supportedNetworks, deviceState, isDebug, symbol) =>
        returnStableArrayIfEmpty(
            filterReceiveAccounts({ accounts, supportedNetworks, deviceState, symbol, isDebug }),
        ),
);

export const selectBuyFormReceiveAccountKey = (state: BuyFormSelectorState) => {
    const receiveAccounts = selectBuyFormReceiveAccounts(state);
    const { receiveAccountKey } = selectBuyForm(state);

    return receiveAccounts.some(({ key }) => key === receiveAccountKey)
        ? receiveAccountKey
        : receiveAccounts[0]?.key;
};

export const selectBuyFormBaseCurrencyRateTicker = createMemoizedSelector(
    [selectBuyFormAsset],
    (asset): TickerId | undefined =>
        asset
            ? {
                  symbol: mapTestnetSymbol(asset.networkSymbol),
                  tokenAddress: asset.isNativeToken ? undefined : asset.contractAddress,
              }
            : undefined,
);

const selectBuyFormBaseCurrencyConversion = createMemoizedSelector(
    [
        selectBuyFormAsset,
        selectBuyFormBaseCurrencyRateTicker,
        selectBaseCurrency,
        selectIsBaseCurrencyInSats,
        selectCurrentFiatRates,
    ],
    (asset, ticker, baseCurrency, isBaseCurrencyInSats, currentFiatRates) =>
        asset && ticker
            ? {
                  rate: currentFiatRates?.[
                      getFiatRateKey(ticker.symbol, baseCurrency, ticker.tokenAddress)
                  ]?.rate,
                  symbol: asset.networkSymbol,
                  baseCurrency,
                  decimals: getNetworkDecimalsWithFallback(asset.networkSymbol),
                  // TODO(#36170): follow the sats unit
                  isAmountInSats: false,
                  isBaseCurrencyInSats,
              }
            : undefined,
);

export const selectBuyFormAmount = createMemoizedSelector(
    [
        buyFormSelectors.selectAmount,
        buyFormSelectors.selectAmountInput,
        selectBuyFormBaseCurrencyConversion,
    ],
    (amount, amountInput, conversion) => {
        if (amountInput !== 'baseCurrency') {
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
    getNetworkDecimalsWithFallback(selectBuyFormAsset(state)?.networkSymbol);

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

    // TODO(#36170): follow the sats unit
    return quoteCryptoAmount
        ? truncateCryptoAmount(
              new BigNumber(quoteCryptoAmount),
              selectBuyFormCryptoDecimals(state),
          ).toFixed()
        : '';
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
        buyFormSelectors.selectAmount,
        buyFormSelectors.selectAmountInput,
        selectBuyFormCryptoAmount,
        selectBuyFormBaseCurrencyConversion,
    ],
    (amount, amountInput, cryptoAmount, conversion) => {
        if (amountInput === 'baseCurrency') {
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
    ],
    (
        amountInCrypto,
        amountLimits,
        fiatCurrency,
        fiatDecimals,
        cryptoDecimals,
    ): BuyFormValidationContext => ({
        amountInCrypto,
        amountLimits,
        fiatDecimals,
        fiatCurrencyLabel: fiatCurrency.toUpperCase(),
        cryptoDecimals,
    }),
);

export const selectBuyFormValidation = createMemoizedSelector(
    [selectBuyFormAmount, selectBuyFormValidationContext],
    (amount, context) => validateFormSchema(buyFormSchema, { amount }, context),
);

export const selectBuyFormAmountError = (
    state: BuyFormSelectorState,
): TradingAmountError | undefined => selectBuyFormValidation(state).errors.amount;

const selectBuyFormIsQuotesRequestAllowed = (state: BuyFormSelectorState) =>
    selectBuyFormIsOpen(state) &&
    parseFloat(selectBuyFormAmount(state)) > 0 &&
    !selectBuyFormAmountError(state) &&
    !!selectBuyFormAsset(state) &&
    !isCountrySubdivisionEmpty(selectBuyFormCountry(state), selectBuyFormCountrySubdivision(state));

export const selectBuyFormQuotesRequestKey = (state: BuyFormSelectorState) => {
    if (!selectBuyFormIsQuotesRequestAllowed(state)) {
        return undefined;
    }

    return [
        selectBuyFormAmount(state),
        selectBuyFormAmountInCrypto(state),
        selectBuyFormFiatCurrency(state),
        selectBuyFormCryptoId(state),
        selectBuyFormCountry(state),
        selectBuyFormCountrySubdivision(state),
    ].join('|');
};

export const selectBuyFormQuotesRequest = (state: BuyFormSelectorState) => {
    const asset = selectBuyFormAsset(state);

    if (!asset || !selectBuyFormIsQuotesRequestAllowed(state)) {
        return undefined;
    }

    const country = selectBuyFormCountry(state);
    const formValues: TradingBuyFormProps = {
        fiatInput: selectBuyFormFiatAmount(state) || undefined,
        cryptoInput: selectBuyFormCryptoAmount(state) || undefined,
        amountInCrypto: selectBuyFormAmountInCrypto(state),
        currencySelect: buildTradingFiatOption(selectBuyFormFiatCurrency(state)),
        cryptoSelect: asset,
        countrySelect: getDefaultCountry(country),
        countrySubdivisionSelect: getDefaultCountrySubdivision(
            selectBuyFormCountrySubdivision(state),
            country,
        ),
    };

    // TODO(#36170): follow the sats unit
    return { formValues, network: getNetwork(asset.networkSymbol), shouldSendInSats: false };
};

export const selectBuyFormHasQuote = (state: BuyFormSelectorState) => !!selectBuyFormQuote(state);

export const selectBuyFormIsSubmittable = (state: BuyFormSelectorState) =>
    selectBuyFormIsQuotesRequestAllowed(state) &&
    !selectBuyFormIsFetchingQuotes(state) &&
    !!selectBuyFormReceiveAccountKey(state) &&
    !!selectBuyFormQuote(state);
