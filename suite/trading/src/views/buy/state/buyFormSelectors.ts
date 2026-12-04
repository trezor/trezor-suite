import { type SelectedAccountRootState, selectSelectedAccountKey } from '@suite/account';
import { type DebugRootState } from '@suite/debug';
import { type NetworkSupportRootState, selectIsNetworkSupported } from '@suite/discovery';
import { type DeviceRootState } from '@suite-common/device';
import { type NetworksRootState, selectNetworkConfigs } from '@suite-common/networks';
import {
    TRADING_DEFAULT_CRYPTO_CURRENCY,
    type TradingAmountError,
    type TradingBuyFormProps,
    type TradingRootState,
    buildTradingFiatOption,
    createAssetOption,
    cryptoIdToNetworkSymbol,
    getBaseCurrencyAmountFromCrypto,
    getCryptoAmountFromBaseCurrency,
    getCryptoId,
    getDefaultCountry,
    getDefaultCountrySubdivision,
    getNetworkDecimalsWithFallback,
    getSupportedFiatCurrencyWithFallback,
    isCountrySubdivisionEmpty,
    mapFiatCurrencyCodeToBaseCurrencyCode,
    mapTestnetSymbol,
    selectTradingBuyAmountLimits,
    selectTradingBuyInfo,
    selectTradingBuyReceiveAccountKey,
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
    selectBaseCurrency,
    selectCurrentFiatRates,
    selectIsBaseCurrencyInSats,
} from '@suite-common/wallet-core';
import { type TickerId } from '@suite-common/wallet-types';
import { getDecimalsForBaseCurrency, getFiatRateKey } from '@suite-common/wallet-utils';
import { createWeakMapSelector } from '@trezor/redux-utils';

import { type BuyFormValidationContext, buyFormSchema } from './buyFormSchema';
import { type TradingBuyFormRootState } from './buyFormSlice';
import { validateFormSchema } from './validateFormSchema';
import { selectTradingReceiveAccounts } from '../../../state/receive/receiveSelectors';
import {
    getReceiveAccountKey,
    getReceiveAddress,
    getReceiveExtraField,
} from '../../../state/receive/receiveUtils';

export type BuyFormSelectorState = TradingBuyFormRootState &
    TradingRootState &
    AccountsRootState &
    DeviceRootState &
    DebugRootState &
    NetworkSupportRootState &
    SelectedAccountRootState &
    NetworksRootState &
    WalletSettingsRootState &
    FiatRatesRootState;

const createMemoizedSelector = createWeakMapSelector.withTypes<BuyFormSelectorState>();

export const selectBuyFormIsOpen = (state: TradingBuyFormRootState) => state.tradingBuyForm.isOpen;

export const selectBuyFormIsFetchingQuotes = (state: TradingBuyFormRootState) =>
    state.tradingBuyForm.isFetchingQuotes;

export const selectBuyFormAmountInCrypto = (state: TradingBuyFormRootState) =>
    state.tradingBuyForm.amountInput !== 'fiat';

export const selectBuyFormCryptoId = (state: TradingBuyFormRootState) =>
    state.tradingBuyForm.cryptoId ?? getCryptoId(TRADING_DEFAULT_CRYPTO_CURRENCY);

export const selectBuyFormFiatCurrency = (state: BuyFormSelectorState) =>
    state.tradingBuyForm.fiatCurrency ??
    getSupportedFiatCurrencyWithFallback(selectBaseCurrency(state));

export const selectBuyFormCountry = (state: BuyFormSelectorState) =>
    state.tradingBuyForm.country ??
    getDefaultCountry(toTradingCountryCode(selectTradingBuyInfo(state)?.buyInfo.country)).value;

export const selectBuyFormCountrySubdivision = (state: BuyFormSelectorState) => {
    const { country, countrySubdivision } = state.tradingBuyForm;

    return country ? countrySubdivision : selectTradingBuyInfo(state)?.buyInfo.subdivision;
};

export const selectBuyFormPaymentMethod = (state: BuyFormSelectorState) =>
    selectTradingSelectedPaymentMethodByType(state, 'buy', state.tradingBuyForm.paymentMethod)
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

export const selectBuyFormReceiveAccounts = (state: BuyFormSelectorState) =>
    selectTradingReceiveAccounts(state, cryptoIdToNetworkSymbol(selectBuyFormCryptoId(state)));

export const selectBuyFormReceive = (state: TradingBuyFormRootState) =>
    state.tradingBuyForm.receive;

// TODO: @suite/account is desktop-only; inject it per platform when the state moves to suite-common.
export const selectBuyFormReceiveAccountKey = createMemoizedSelector(
    [
        selectBuyFormReceive,
        selectBuyFormReceiveAccounts,
        selectTradingBuyReceiveAccountKey,
        selectSelectedAccountKey,
    ],
    (receive, receiveAccounts, persistedAccountKey, walletSelectedAccountKey) =>
        getReceiveAccountKey({
            receive,
            receiveAccounts,
            persistedAccountKey,
            walletSelectedAccountKey,
        }),
);

export const selectBuyFormReceiveAccount = createMemoizedSelector(
    [selectBuyFormReceiveAccounts, selectBuyFormReceiveAccountKey],
    (receiveAccounts, receiveAccountKey) =>
        receiveAccounts.find(account => account.key === receiveAccountKey) ?? null,
);

export const selectBuyFormCanUseExternalAddress = (state: BuyFormSelectorState) =>
    !selectBuyFormQuote(state)?.tags?.includes('noExternalAddress');

export const selectBuyFormReceiveAddress = createMemoizedSelector(
    [selectBuyFormReceive, selectBuyFormReceiveAccount, selectBuyFormCanUseExternalAddress],
    (receive, receiveAccount, canUseExternalAddress) =>
        getReceiveAddress({ receive, receiveAccount, canUseExternalAddress }),
);

export const selectBuyFormReceiveExtraField = (state: TradingBuyFormRootState) =>
    getReceiveExtraField(selectBuyFormReceive(state));

// TODO: @suite/discovery is desktop-only; inject it per platform when the state moves to suite-common.
export const selectBuyFormCanAddReceiveAccount = (state: BuyFormSelectorState) => {
    const networkSymbol = cryptoIdToNetworkSymbol(selectBuyFormCryptoId(state));

    return !!networkSymbol && selectIsNetworkSupported(state, networkSymbol);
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
                  isAmountInSats: false,
                  isBaseCurrencyInSats,
              }
            : undefined,
);

export const selectBuyFormAmount = createMemoizedSelector(
    [
        state => state.tradingBuyForm.amount,
        state => state.tradingBuyForm.amountInput,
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

export const selectBuyFormFiatAmount = (state: BuyFormSelectorState) =>
    selectBuyFormAmountInCrypto(state)
        ? (selectBuyFormQuote(state)?.fiatStringAmount ?? '')
        : selectBuyFormAmount(state);

export const selectBuyFormCryptoAmount = (state: BuyFormSelectorState) =>
    selectBuyFormAmountInCrypto(state)
        ? selectBuyFormAmount(state)
        : (selectBuyFormQuote(state)?.receiveStringAmount ?? '');

export const selectBuyFormIsAmountLoading = (
    state: BuyFormSelectorState,
    side: 'fiat' | 'crypto',
) =>
    selectBuyFormIsFetchingQuotes(state) &&
    selectBuyFormAmountInCrypto(state) !== (side === 'crypto') &&
    selectBuyFormAmount(state) !== '';

export const selectBuyFormBaseCurrencyAmount = createMemoizedSelector(
    [
        state => state.tradingBuyForm.amount,
        state => state.tradingBuyForm.amountInput,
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
        state => selectBuyFormAsset(state)?.networkSymbol,
    ],
    (amountInCrypto, amountLimits, fiatCurrency, networkSymbol): BuyFormValidationContext => ({
        amountInCrypto,
        amountLimits,
        fiatDecimals: getDecimalsForBaseCurrency({
            code: mapFiatCurrencyCodeToBaseCurrencyCode(fiatCurrency) ?? '',
            isInSats: false,
        }),
        fiatCurrencyLabel: fiatCurrency.toUpperCase(),
        cryptoDecimals: getNetworkDecimalsWithFallback(networkSymbol),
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

    return { formValues, network: getNetwork(asset.networkSymbol), shouldSendInSats: false };
};

const selectBuyFormIsQuoteReady = (state: BuyFormSelectorState) =>
    selectBuyFormIsQuotesRequestAllowed(state) &&
    !selectBuyFormIsFetchingQuotes(state) &&
    !!selectBuyFormQuote(state);

export const selectBuyFormIsReceiveAddressMissing = (state: BuyFormSelectorState) =>
    selectBuyFormIsQuoteReady(state) && !selectBuyFormReceiveAddress(state);

export const selectBuyFormIsSubmittable = (state: BuyFormSelectorState) =>
    selectBuyFormIsQuoteReady(state) && !!selectBuyFormReceiveAddress(state);
