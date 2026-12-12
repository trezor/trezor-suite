import { type DeviceRootState } from '@suite-common/device';
import { truncateCryptoAmount } from '@suite-common/formatters';
import { type NetworksRootState, selectNetworkConfigs } from '@suite-common/networks';
import { getNetwork } from '@suite-common/wallet-config';
import {
    type AccountsRootState,
    type FiatRatesRootState,
    type WalletSettingsRootState,
    selectBaseCurrency,
    selectCurrentFiatRates,
    selectIsBaseCurrencyInSats,
} from '@suite-common/wallet-core';
import { type TickerId } from '@suite-common/wallet-types';
import { getDecimalsForBaseCurrency, getFiatRateKey } from '@suite-common/wallet-utils';
import { createWeakMapSelector } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { type BuyFormValidationContext, buyFormSchema } from './buyFormSchema';
import { type BuyFormRootState } from './buyFormSlice';
import { TRADING_DEFAULT_CRYPTO_CURRENCY } from '../../constants';
import { type TradingRootState } from '../../reducers/tradingCommonReducer';
import {
    selectTradingBuyAmountLimits,
    selectTradingBuyInfo,
    selectTradingBuyOfferQuotes,
    selectTradingCoins,
    selectTradingInfo,
    selectTradingSelectedPaymentMethodByType,
    selectTradingSelectedQuoteByFormValues,
} from '../../selectors/tradingSelectors';
import { type TradingBuyFormProps } from '../../types';
import {
    cryptoIdToNetworkSymbol,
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
import { createAssetOption } from '../../utils/createAssetOption';
import {
    buildTradingFiatOption,
    getSupportedFiatCurrencyWithFallback,
    mapFiatCurrencyCodeToBaseCurrencyCode,
} from '../../utils/currencyUtils';
import { getOfferedProvider } from '../../utils/offerProviderUtils';
import { getReceiveExtraField } from '../../utils/receiveSelectionUtils';
import { type TradingAmountError } from '../../validation/tradingAmountValidation';
import { validateFormSchema } from '../../validation/validateFormSchema';

export type BuyFormSelectorState = BuyFormRootState &
    TradingRootState &
    AccountsRootState &
    DeviceRootState &
    NetworksRootState &
    WalletSettingsRootState &
    FiatRatesRootState;

const createMemoizedSelector = createWeakMapSelector.withTypes<BuyFormSelectorState>();

const selectBuyForm = (state: BuyFormRootState) => state.tradingForms.buy;

export const selectBuyFormIsOpen = (state: BuyFormRootState) => selectBuyForm(state).isOpen;

export const selectBuyFormIsFetchingQuotes = (state: BuyFormRootState) =>
    selectBuyForm(state).isFetchingQuotes;

const selectBuyFormTypedAmount = (state: BuyFormRootState) => selectBuyForm(state).amount;

const selectBuyFormAmountInput = (state: BuyFormRootState) => selectBuyForm(state).amountInput;

export const selectBuyFormAmountInCrypto = (state: BuyFormRootState) =>
    selectBuyFormAmountInput(state) !== 'fiat';

export const selectBuyFormCryptoId = (state: BuyFormRootState) =>
    selectBuyForm(state).cryptoId ?? getCryptoId(TRADING_DEFAULT_CRYPTO_CURRENCY);

export const selectBuyFormReceive = (state: BuyFormRootState) => selectBuyForm(state).receive;

export const selectBuyFormNetworkSymbol = (state: BuyFormRootState) =>
    cryptoIdToNetworkSymbol(selectBuyFormCryptoId(state));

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

export const selectBuyFormOfferQuotes = (state: BuyFormSelectorState) =>
    selectTradingBuyOfferQuotes(state, selectBuyFormPaymentMethod(state));

const selectBuyFormProvider = (state: BuyFormSelectorState) =>
    getOfferedProvider(selectBuyFormOfferQuotes(state), selectBuyForm(state).provider);

export const selectBuyFormQuote = (state: BuyFormSelectorState) =>
    selectTradingSelectedQuoteByFormValues(state, 'buy', {
        provider: selectBuyFormProvider(state),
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

export const selectBuyFormCanUseExternalAddress = (state: BuyFormSelectorState) =>
    !selectBuyFormQuote(state)?.tags?.includes('noExternalAddress');

export const selectBuyFormReceiveExtraField = (state: BuyFormRootState) =>
    getReceiveExtraField(selectBuyFormReceive(state));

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
    [selectBuyFormTypedAmount, selectBuyFormAmountInput, selectBuyFormBaseCurrencyConversion],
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
        selectBuyFormTypedAmount,
        selectBuyFormAmountInput,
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

export const selectBuyFormIsSubdivisionMissing = (state: BuyFormSelectorState) =>
    isCountrySubdivisionEmpty(selectBuyFormCountry(state), selectBuyFormCountrySubdivision(state));

const selectBuyFormIsQuotesRequestAllowed = (state: BuyFormSelectorState) =>
    selectBuyFormIsOpen(state) &&
    parseFloat(selectBuyFormAmount(state)) > 0 &&
    !selectBuyFormAmountError(state) &&
    !!selectBuyFormAsset(state) &&
    !selectBuyFormIsSubdivisionMissing(state);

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

export const selectBuyFormIsQuoteReady = (state: BuyFormSelectorState) =>
    selectBuyFormIsQuotesRequestAllowed(state) &&
    !selectBuyFormIsFetchingQuotes(state) &&
    selectBuyFormHasQuote(state);

export const selectBuyFormHasNoOffer = (state: BuyFormSelectorState) =>
    selectBuyFormIsQuotesRequestAllowed(state) &&
    !selectBuyFormIsFetchingQuotes(state) &&
    !selectBuyFormHasQuote(state);
