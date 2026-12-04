import { Platform } from 'react-native';

import { type BuyTrade, type CryptoId } from 'invity-api';

import {
    type TradingBuyCatalog,
    type TradingCountryCode,
    type TradingPaymentMethodProps,
    bestBuyQuotePerPaymentMethodProjection,
    getCurrencyLabel,
    getDefaultCountrySubdivision,
    getTradingQuotesByPaymentMethod,
    nonSanctionedRegional,
    selectTradingBuyAccountKey,
    selectTradingBuyReceiveAddress,
    selectTradingBuySupportedCryptoIds,
    selectTradingCoins,
    selectValidTradingBuyQuotes,
} from '@suite-common/trading';
import {
    type AccountsRootState,
    selectAccountByKey,
    selectBaseCurrency,
} from '@suite-common/wallet-core';
import { FeatureFlag, selectIsFeatureFlagEnabled } from '@suite-native/feature-flags';
import {
    coinInfoToTradeableAsset,
    getReceiveAccountFromAccountAndAddressString,
} from '@suite-native/trading-atoms';
import { type BuyFormValues, type FiatCurrencyItem } from '@suite-native/trading-types';

import { getAssetByEnabledNetworksFilter, getDefaultFiatCurrency } from '../utils';
import {
    selectTradingResidenceCountry,
    selectTradingResidenceCountrySubdivision,
} from './residenceSelectors';
import {
    type TradingRootState,
    createMemoizedSelector,
    createMemoizedSelectorWithAccounts,
    createMemoizedSelectorWithWalletSettings,
    createTradingWithFeatureFlagsMemoizedSelector,
} from '../reducers';

export const selectTradingBuy = (state: TradingRootState) => state.wallet.trading.buy;

const selectBuyReceiveAccount = (state: TradingRootState & AccountsRootState) => {
    const tradingAccountKey = selectTradingBuyAccountKey(state);

    return tradingAccountKey ? selectAccountByKey(state, tradingAccountKey) : null;
};

export const selectBuySelectedReceiveAccount = createMemoizedSelectorWithAccounts(
    [selectBuyReceiveAccount, selectTradingBuyReceiveAddress],
    (account, receiveAddress) => {
        if (!account) {
            return undefined;
        }

        return getReceiveAccountFromAccountAndAddressString(account, receiveAddress);
    },
);

/**
 * The assets of the buy catalog's crypto ids that the coin info lists on an enabled network.
 */
export const selectBuyTradeableAssets = createTradingWithFeatureFlagsMemoizedSelector(
    [
        (state, buyCatalogCryptoIds: ReadonlySet<CryptoId> | undefined) =>
            selectTradingBuySupportedCryptoIds(state, buyCatalogCryptoIds),
        selectTradingCoins,
        state => selectIsFeatureFlagEnabled(state, FeatureFlag.AreDebugOnlyNetworksEnabled),
        state => selectIsFeatureFlagEnabled(state, FeatureFlag.AreExperimentalOnlyNetworksEnabled),
    ],
    (cryptoIds, coins, areDebugOnlyNetworksEnabled, areExperimentalOnlyNetworksEnabled) => {
        if (!coins || !cryptoIds) {
            return [];
        }

        return cryptoIds
            .flatMap(cryptoId => {
                const coinInfo = coins[cryptoId];
                if (!coinInfo) return [];

                return [coinInfoToTradeableAsset(cryptoId, coinInfo)];
            })
            .filter(
                getAssetByEnabledNetworksFilter(
                    areDebugOnlyNetworksEnabled,
                    areExperimentalOnlyNetworksEnabled,
                ),
            );
    },
);

export const selectBuyFormDefaultValues = createMemoizedSelectorWithWalletSettings(
    [
        (_: TradingRootState, buyCatalog: TradingBuyCatalog | undefined) => buyCatalog,
        selectTradingCoins,
        selectTradingResidenceCountry,
        selectTradingResidenceCountrySubdivision,
        selectBaseCurrency,
    ],
    (buyCatalog, coins, residenceCountry, residenceCountrySubdivision, baseCurrency) => {
        if (!buyCatalog || !coins) {
            return {};
        }

        const { suggestedFiatCurrency } = buyCatalog.buyInfo;
        const country = residenceCountry ?? (buyCatalog.buyInfo.country as TradingCountryCode);

        const fiatCurrency = getDefaultFiatCurrency({
            baseCurrency,
            supportedFiatCurrencies: buyCatalog.supportedFiatCurrencies,
            suggestedFiatCurrency,
        });
        const countryDefaultValue =
            nonSanctionedRegional.getCountryOptionWithWorldwideFallback(country);

        const countrySubdivisionDefaultValue = getDefaultCountrySubdivision(
            residenceCountrySubdivision,
            countryDefaultValue.value,
        );

        return {
            fiatCurrency,
            country: countryDefaultValue,
            countrySubdivision: countrySubdivisionDefaultValue,
            amountInCrypto: false,
        } as Partial<BuyFormValues>;
    },
);

export const getBuySupportedFiatCurrencyItems = (
    buyCatalog: TradingBuyCatalog,
): FiatCurrencyItem[] =>
    Array.from(buyCatalog.supportedFiatCurrencies, code => ({
        value: code,
        displayValue: code.toUpperCase(),
        label: getCurrencyLabel(code),
    }));

export const selectBuyAmountLimits = (state: TradingRootState) =>
    selectTradingBuy(state).amountLimits;

export const selectValidTradingBuyQuotesNative = createMemoizedSelector(
    [
        selectValidTradingBuyQuotes as unknown as (
            state: TradingRootState,
        ) => ReturnType<typeof selectValidTradingBuyQuotes>,
    ],
    quotes => {
        const isProviderAllowed = ({ exchange }: BuyTrade) => exchange !== 'simplex';
        const isAllowedOnPlatform = Platform.select<(quote: BuyTrade) => boolean>({
            ios: () => true,
            default: ({ paymentMethod }) => paymentMethod !== 'applePay',
        });

        return quotes.filter(isProviderAllowed).filter(isAllowedOnPlatform);
    },
);

export const selectBuyBestQuotesForAvailablePaymentMethods = createMemoizedSelector(
    [selectValidTradingBuyQuotesNative],
    bestBuyQuotePerPaymentMethodProjection,
);

export const selectBuyQuotesByPaymentMethodNative = createMemoizedSelector(
    [
        selectValidTradingBuyQuotesNative,
        (_: TradingRootState, paymentMethod: TradingPaymentMethodProps | undefined) =>
            paymentMethod,
    ],
    (quotes, paymentMethod) => ({
        fixed: paymentMethod ? getTradingQuotesByPaymentMethod<'buy'>(quotes, paymentMethod) : [],
    }),
);
