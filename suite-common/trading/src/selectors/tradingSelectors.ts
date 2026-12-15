import {
    type BuyCryptoPaymentMethod,
    type BuyTrade,
    type Coins,
    type CryptoId,
    type ExchangeTrade,
    type FiatCurrencyCode,
    type Platforms,
    type SellCryptoPaymentMethod,
    type SellFiatTrade,
} from 'invity-api';

import {
    type DeviceRootState,
    selectDeviceFirmwareVersion,
    selectDeviceKeyByStaticSessionId,
    selectDeviceUnavailableCapabilities,
} from '@suite-common/device';
import { type NetworksRootState, selectSupportedNetworkSymbols } from '@suite-common/networks';
import { type DeviceKey } from '@suite-common/suite-types';
import { type TokenMetadata, type TokenMetadataSource } from '@suite-common/token';
import {
    type TokenDefinitionsRootState,
    selectTokenDefinitions,
} from '@suite-common/token-definitions';
import { toTokenAddress } from '@suite-common/tokens';
import {
    type NetworkSymbolExtended,
    getNetwork,
    getTxExplorerUrl,
    isNetworkSymbol,
} from '@suite-common/wallet-config';
import {
    type AccountsRootState,
    type ExplorerState,
    type TransactionsRootState,
    selectAccountByKey,
    selectAccountTransactions,
    selectAccounts,
    selectDeviceAccounts,
    selectExplorer,
    selectTransactionByAccountKeyAndTxid,
    selectVisibleDeviceAccounts,
} from '@suite-common/wallet-core';
import {
    type Account,
    type AccountKey,
    type SelectedAccountStatus,
} from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';
import { exhaustive } from '@trezor/type-utils';
import { unique, versionUtils } from '@trezor/utils';

import {
    TRADING_DEFAULT_CRYPTO_CURRENCY,
    TRADING_EXCHANGE_DEFAULT_SEND_CRYPTO_ID,
    TRADING_EXCHANGE_FORM_DEX,
    TRADING_SLIP24_MIN_FIRMWARE_VERSION,
    TRADING_SLIP24_SELL_MIN_FIRMWARE_VERSION,
    TRADING_SLIP24_SUPPORTED_NETWORK_TYPES,
} from '../constants';
import {
    EMPTY_GROUPED_EXCHANGE_QUOTES_BY_RATE_TYPE,
    type GroupedExchangeQuotesByRateType,
    groupExchangeQuotesByRateTypeProjection,
} from './utils/groupExchangeQuotesByRateTypeProjection';
import {
    EMPTY_GROUPED_TRADING_EXCHANGE_QUOTES,
    type GroupedTradingExchangeQuotes,
    groupTradingExchangeQuotesProjection,
} from './utils/groupTradingExchangeQuotesProjection';
import { bestQuotePerPaymentMethodProjection } from './utils/quotePerPaymentMethodProjection';
import { type BuyInfo } from '../reducers/buyReducer';
import { type ExchangeInfo } from '../reducers/exchangeReducer';
import { type SellInfo } from '../reducers/sellReducer';
import type { TradingRootState } from '../reducers/tradingCommonReducer';
import {
    type SelectedTradingAsset,
    type TradingBuyPaymentMethodProps,
    type TradingExchangeAllowance,
    type TradingExchangeFormType,
    type TradingFiatCurrenciesProps,
    type TradingPaymentMethodListProps,
    type TradingPaymentMethodProps,
    type TradingSellPaymentMethodProps,
    type TradingTradeMapProps,
    type TradingTransaction,
    type TradingTransactionExchange,
    type TradingTransactionSell,
    type TradingType,
} from '../types';
import {
    cryptoIdToNetwork,
    cryptoIdToNetworkAndContractAddress,
    cryptoIdToNetworkSymbol,
    cryptoIdToNetworkSymbolAndContractAddress,
    getCryptoId,
    getTradingQuotesByPaymentMethod,
    getTradingQuotesDedupedByProvider,
    isBuyTrade,
    isExchangeProvider,
    testnetToProdCryptoId,
} from '../utils';
import {
    findPendingApprovalTxid,
    getApprovalFlowStepStatuses,
} from '../utils/exchange/approvalFlowUtils';
import {
    getExchangeAllowanceKey,
    isSameExchangeAllowanceKey,
} from '../utils/exchange/exchangeAllowanceUtils';
import {
    getDisplayNetworkFee,
    hasEip712SignDataType,
    requiresErc20Approval,
} from '../utils/exchange/exchangeUtils';
import {
    getTradingCoinInfoByCryptoId,
    getTradingCoinSymbolByCryptoId,
    getTradingNativeCoinSymbolByCryptoId,
    getTradingPlatformsInfoByCryptoId,
    getTradingSymbolAndContractAddressByCryptoId,
} from '../utils/infoUtils';
import { isAccountEligibleForTrade } from '../utils/tradingAccountUtils';

export { EMPTY_GROUPED_TRADING_EXCHANGE_QUOTES, type GroupedTradingExchangeQuotes };
export { EMPTY_GROUPED_EXCHANGE_QUOTES_BY_RATE_TYPE, type GroupedExchangeQuotesByRateType };

type SelectedAccountRootState = {
    wallet: {
        selectedAccount: SelectedAccountStatus;
    };
};

export type TradingRootStateWithAccounts = TradingRootState & AccountsRootState;

export type TradingRootStateWithDeviceAndAccounts = TradingRootStateWithAccounts &
    DeviceRootState &
    SelectedAccountRootState;

export type TradingFormAccountRootState = TradingRootStateWithDeviceAndAccounts &
    TokenDefinitionsRootState;

export type TradingBuyInfoSelector = Omit<
    BuyInfo,
    'supportedCryptoCurrencies' | 'supportedFiatCurrencies' | 'buyInfo'
> & {
    buyInfo: Omit<BuyInfo['buyInfo'], 'defaultAmountsOfFiatCurrencies'> & {
        defaultAmountsOfFiatCurrencies: TradingFiatCurrenciesProps;
    };
    supportedCryptoCurrencies: Set<CryptoId>;
    supportedFiatCurrencies: Set<FiatCurrencyCode>;
};

export type TradingExchangeInfoSelector = Omit<ExchangeInfo, 'buyCryptoIds' | 'sellCryptoIds'> & {
    buyCryptoIds: Set<CryptoId>;
    sellCryptoIds: Set<CryptoId>;
};

export type TradingSellInfoSelector = Omit<
    SellInfo,
    'supportedCryptoCurrencies' | 'supportedFiatCurrencies'
> & {
    supportedCryptoCurrencies: Set<CryptoId>;
    supportedFiatCurrencies: Set<FiatCurrencyCode>;
};

const createNetworkMemoizedSelector = createWeakMapSelector.withTypes<
    TradingRootState & NetworksRootState
>();

const createMemoizedSelector = createWeakMapSelector.withTypes<TradingRootState>();
const createMemoizedSelectorWithAccounts =
    createWeakMapSelector.withTypes<TradingRootStateWithAccounts>();
const createMemoizedDeviceSelector = createWeakMapSelector.withTypes<DeviceRootState>();
const createMemoizedSelectorWithDeviceAndAccounts =
    createWeakMapSelector.withTypes<TradingRootStateWithDeviceAndAccounts>();
const createMemoizedFormAccountSelector =
    createWeakMapSelector.withTypes<TradingFormAccountRootState>();
const createMemoizedFormAccountTransactionsSelector = createWeakMapSelector.withTypes<
    TradingFormAccountRootState & TransactionsRootState
>();

export const bestBuyQuotePerPaymentMethodProjection = (quotes: BuyTrade[]) =>
    bestQuotePerPaymentMethodProjection<BuyCryptoPaymentMethod, BuyTrade>(
        quotes,
        (aRate, bRate) => aRate - bRate,
    );

export const bestSellQuotePerPaymentMethodProjection = (quotes: SellFiatTrade[]) =>
    bestQuotePerPaymentMethodProjection<SellCryptoPaymentMethod, SellFiatTrade>(
        quotes,
        (aRate, bRate) => bRate - aRate,
    );

export const selectTradingInfo = (state: TradingRootState) => state.wallet?.trading?.info;

export const selectTradingBuyState = (state: TradingRootState) => state.wallet.trading.buy;

export const selectTradingExchangeState = (state: TradingRootState) =>
    state.wallet.trading.exchange;

export const selectTradingSellState = (state: TradingRootState) => state.wallet.trading.sell;

export const selectIsTradingBuyFullyLoaded = createMemoizedSelector(
    [selectTradingInfo, (state: TradingRootState) => selectTradingBuyState(state).buyInfo],
    (info, buyInfo) =>
        !!(info?.coins && info?.platforms && buyInfo) && buyInfo.buyInfo?.providers.length > 0,
);

export const selectTradingBtcSwapComposeTemplate = (state: TradingRootState) =>
    state.wallet?.trading?.info?.config?.btcSwapComposeTemplate;

export const selectTradingCoins = (state: TradingRootState): Coins | undefined =>
    state.wallet.trading.info.coins;

export const selectTradingPlatforms = (state: TradingRootState) =>
    selectTradingInfo(state).platforms;

/** Catalog tokens as token metadata, so a token the user does not hold has a name and symbol. */
export const selectTradingTokenMetadataSources = createMemoizedSelector(
    [selectTradingCoins],
    (coins): TokenMetadataSource[] => {
        const tokensByNetwork = new Map<NetworkSymbol, TokenMetadata[]>();

        for (const [cryptoId, coin] of Object.entries(coins ?? {})) {
            const { network, contractAddress } = cryptoIdToNetworkAndContractAddress(
                cryptoId as CryptoId,
            );
            if (!network || !contractAddress) continue;

            const tokens = tokensByNetwork.get(network.symbol) ?? [];
            tokens.push({
                contract: toTokenAddress(contractAddress),
                name: coin.name,
                symbol: coin.symbol.toUpperCase(),
            });
            tokensByNetwork.set(network.symbol, tokens);
        }

        return Array.from(tokensByNetwork, ([networkSymbol, tokens]) => ({
            networkSymbol,
            tokens,
        }));
    },
);

export const selectTradingBuyInfo = createMemoizedSelector(
    [state => selectTradingBuyState(state).buyInfo],
    (buyInfo): TradingBuyInfoSelector | undefined => {
        if (!buyInfo) return;

        const defaultAmountsOfFiatCurrencies: TradingFiatCurrenciesProps = new Map();

        if (buyInfo.buyInfo.defaultAmountsOfFiatCurrencies) {
            Object.entries(buyInfo.buyInfo.defaultAmountsOfFiatCurrencies).forEach(
                ([key, value]) => {
                    defaultAmountsOfFiatCurrencies.set(key as FiatCurrencyCode, value.toString());
                },
            );
        }

        return {
            ...buyInfo,
            buyInfo: {
                ...buyInfo.buyInfo,
                defaultAmountsOfFiatCurrencies,
            },
            supportedCryptoCurrencies: new Set(buyInfo.supportedCryptoCurrencies),
            supportedFiatCurrencies: new Set(buyInfo.supportedFiatCurrencies),
        };
    },
);

export const selectTradingExchangeInfo = createMemoizedSelector(
    [state => selectTradingExchangeState(state).exchangeInfo],
    (exchangeInfo): TradingExchangeInfoSelector | undefined => {
        if (!exchangeInfo) return;

        return {
            ...exchangeInfo,
            buyCryptoIds: new Set(exchangeInfo.buyCryptoIds),
            sellCryptoIds: new Set(exchangeInfo.sellCryptoIds),
        };
    },
);

export const selectTradingSellInfo = createMemoizedSelector(
    [state => selectTradingSellState(state).sellInfo],
    (sellInfo): TradingSellInfoSelector | undefined => {
        if (!sellInfo) return;

        return {
            ...sellInfo,
            supportedFiatCurrencies: new Set(
                sellInfo.supportedFiatCurrencies as FiatCurrencyCode[],
            ),
            supportedCryptoCurrencies: new Set(sellInfo.supportedCryptoCurrencies),
        };
    },
);

export const selectTradingBuy = createMemoizedSelector(
    [selectTradingBuyState, selectTradingBuyInfo],
    (buy, buyInfo) => ({
        ...buy,
        buyInfo,
    }),
);

export const selectTradingExchange = createMemoizedSelector(
    [selectTradingExchangeState, selectTradingExchangeInfo],
    (exchange, exchangeInfo) => ({
        ...exchange,
        exchangeInfo,
    }),
);

export const selectTradingSell = createMemoizedSelector(
    [selectTradingSellState, selectTradingSellInfo],
    (sell, sellInfo) => ({
        ...sell,
        sellInfo,
    }),
);

export const selectIsTradingExchangeFullyLoaded = createMemoizedSelector(
    [selectTradingInfo, selectTradingExchangeInfo],
    (info, exchangeInfo) =>
        !!(info?.coins && info?.platforms && exchangeInfo) &&
        Object.keys(exchangeInfo.providerInfos).length > 0,
);

export const selectIsTradingSellFullyLoaded = createMemoizedSelector(
    [selectTradingInfo, selectTradingSellInfo],
    (info, sellInfo) =>
        !!(info?.coins && info?.platforms && sellInfo) &&
        Object.keys(sellInfo.providerInfos).length > 0,
);

export const selectTradingBuyProviders = (state: TradingRootState) =>
    selectTradingBuyInfo(state)?.providerInfos;

export const selectTradingExchangeProviders = (state: TradingRootState) =>
    selectTradingExchangeInfo(state)?.providerInfos;

export const selectTradingSellProviders = (state: TradingRootState) =>
    selectTradingSellInfo(state)?.providerInfos;

export const selectTradingProvidersByTradeType = (state: TradingRootState, type: TradingType) => {
    switch (type) {
        case 'buy':
            return selectTradingBuyProviders(state);
        case 'exchange':
            return selectTradingExchangeProviders(state);
        case 'sell':
            return selectTradingSellProviders(state);

        default:
            return exhaustive(type);
    }
};

export const selectTradingSupportedFiatCurrenciesByTradeType = (
    state: TradingRootState,
    type: TradingType,
): Set<FiatCurrencyCode> | undefined => {
    switch (type) {
        case 'buy':
            return selectTradingBuyInfo(state)?.supportedFiatCurrencies;
        case 'sell':
            return selectTradingSellInfo(state)?.supportedFiatCurrencies;
        case 'exchange':
            return undefined;

        default:
            return exhaustive(type);
    }
};

export const selectTradingProviderByNameAndTradeType = (
    state: TradingRootState,
    name: string | undefined,
    type: TradingType,
) => {
    if (!name) {
        return undefined;
    }

    return selectTradingProvidersByTradeType(state, type)?.[name];
};

export const selectTradingProviderKycPolicy = (
    state: TradingRootState,
    name: string | undefined,
    type: TradingType,
) => {
    const provider = selectTradingProviderByNameAndTradeType(state, name, type);

    // Only ExchangeProviderInfo has kycPolicyType property
    if (provider && isExchangeProvider(provider)) {
        return provider.kycPolicyType;
    }

    return undefined;
};

export const selectTradingProviderCompanyName = (
    state: TradingRootState,
    name: string | undefined,
    type: TradingType,
) => selectTradingProviderByNameAndTradeType(state, name, type)?.companyName ?? name;

export const selectTradingBuyQuotesRequest = (state: TradingRootState) =>
    selectTradingBuyState(state).quotesRequest;

export const selectTradingBuyFormValues = (state: TradingRootState) =>
    selectTradingBuyState(state).formValues;

export const selectTradingExchangeQuotesRequest = (state: TradingRootState) =>
    selectTradingExchangeState(state).quotesRequest;

export const selectTradingExchangeFormValues = (state: TradingRootState) =>
    selectTradingExchangeState(state).formValues;

export const selectTradingExchangeIsFromRedirect = (state: TradingRootState) =>
    selectTradingExchangeState(state).isFromRedirect;

export const selectTradingExchangeQuotes = (state: TradingRootState) =>
    selectTradingExchangeState(state).quotes;

export const selectTradingExchangeSelectedQuoteTimestamp = (state: TradingRootState) =>
    selectTradingExchangeState(state).selectedQuoteTimestamp;

export const selectTradingSellQuotesRequest = (state: TradingRootState) =>
    selectTradingSellState(state).quotesRequest;

export const selectTradingSellFormValues = (state: TradingRootState) =>
    selectTradingSellState(state).formValues;

export const selectTradingSellIsFromRedirect = (state: TradingRootState) =>
    selectTradingSellState(state).isFromRedirect;

export const selectTradingBuySelectedQuote = (state: TradingRootState) =>
    selectTradingBuyState(state).selectedQuote;

export const selectTradingExchangeSelectedQuote = (state: TradingRootState) =>
    selectTradingExchangeState(state).selectedQuote;

export const selectTradingExchangeApprovalFlow = (state: TradingRootState) =>
    selectTradingExchangeState(state).approvalFlow;

export const selectTradingExchangeAllowance = (state: TradingRootState) =>
    selectTradingExchangeState(state).allowance;

export const selectTradingExchangeSelectedQuoteAllowance = (
    state: TradingRootState,
    accountKey: AccountKey | undefined,
): TradingExchangeAllowance | undefined => {
    const allowance = selectTradingExchangeAllowance(state);
    const key = getExchangeAllowanceKey({
        accountKey,
        quote: selectTradingExchangeSelectedQuote(state),
    });

    return allowance && key && isSameExchangeAllowanceKey(allowance, key) ? allowance : undefined;
};

export const selectTradingExchangeSelectedQuoteSwapSlippage = (state: TradingRootState) =>
    selectTradingExchangeState(state).selectedQuote?.swapSlippage;

export const selectTradingExchangeSelectedQuoteIsDex = (state: TradingRootState) =>
    selectTradingExchangeState(state).selectedQuote?.isDex;

export const selectTradingSellSelectedQuote = (state: TradingRootState) =>
    selectTradingSellState(state).selectedQuote;

export const selectTradeApiInstallSalt = (state: TradingRootState) =>
    state.wallet.trading.tradeApiInstallSalt;

export const selectTradingTrades = (state: TradingRootState) =>
    returnStableArrayIfEmpty(state.wallet.trading.trades);

export const selectTradingTxPayoutTrade = (state: TradingRootState, txid: string) => {
    const trade = selectTradingTrades(state).find(
        (candidate): candidate is TradingTransactionExchange =>
            candidate.tradeType === 'exchange' && candidate.data.receiveTxHash === txid,
    );

    if (!trade || trade.data.isDex || trade.sendTxid === txid) {
        return undefined;
    }

    return trade;
};

export type TradingTxRootState = TradingRootStateWithAccounts &
    TransactionsRootState &
    ExplorerState;

export const selectTradingTxAccountKey = (
    state: TransactionsRootState,
    txid: string,
    sendAccountKey: AccountKey | undefined,
    receiveAccountKey: AccountKey | undefined,
): AccountKey | undefined =>
    [receiveAccountKey, sendAccountKey].find(
        (accountKey): accountKey is AccountKey =>
            !!accountKey && !!selectTransactionByAccountKeyAndTxid(state, accountKey, txid),
    );

export const selectTradingTxExplorerUrl = (
    state: TradingTxRootState,
    txid: string,
    sendAccountKey: AccountKey | undefined,
) => {
    const payoutTrade = selectTradingTxPayoutTrade(state, txid);
    const networkSymbol = payoutTrade
        ? cryptoIdToNetworkSymbol(payoutTrade.data.receive)
        : sendAccountKey && selectAccountByKey(state, sendAccountKey)?.symbol;

    return getTxExplorerUrl(selectExplorer(state, networkSymbol), txid);
};

export const selectTradingTradeApiKey = (state: TradingRootState, tradeKey: string | undefined) =>
    state.wallet.trading.trades.find(trade => trade.key === tradeKey)?.apiKey;

export const selectTradedAccountKeys = createMemoizedSelector([selectTradingTrades], trades =>
    unique(
        trades
            .flatMap(trade => [
                'selectedAccountKey' in trade ? trade.selectedAccountKey : undefined,
                'receiveAccountKey' in trade ? trade.receiveAccountKey : undefined,
                'sendAccountKey' in trade ? trade.sendAccountKey : undefined,
            ])
            .filter((key): key is AccountKey => !!key),
    ),
);

export const selectDeviceTradingTrades: (
    state: TradingRootStateWithDeviceAndAccounts,
    deviceKey: DeviceKey | undefined,
) => TradingTransaction[] = createMemoizedSelectorWithDeviceAndAccounts(
    [selectDeviceAccounts, selectTradingTrades],
    (accounts, trades) => {
        const accountKeys = new Set(accounts.map(({ key }) => key));

        return returnStableArrayIfEmpty(
            trades.filter(trade => {
                const tradeKey =
                    'selectedAccountKey' in trade ? trade.selectedAccountKey : trade.sendAccountKey;

                return tradeKey && accountKeys.has(tradeKey);
            }),
        );
    },
);

export const selectDeviceTradingTradesOrderedByDate: (
    state: TradingRootStateWithDeviceAndAccounts,
    deviceKey: DeviceKey | undefined,
) => TradingTransaction[] = createMemoizedSelectorWithDeviceAndAccounts(
    [selectDeviceTradingTrades],
    trades => trades.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
);

export const selectDeviceHasTradingTrades = (
    state: TradingRootStateWithDeviceAndAccounts,
    deviceKey: DeviceKey | undefined,
) => selectDeviceTradingTrades(state, deviceKey).length > 0;

export const selectTradingTradeByOrderId = (state: TradingRootState, orderId: string | undefined) =>
    selectTradingTrades(state).find(t => orderId && t.data.orderId === orderId);

export const selectTradingAccountKeyByOrderId = (
    state: TradingRootState,
    orderId: string | undefined,
) => {
    const trade = selectTradingTradeByOrderId(state, orderId);

    if (!trade) {
        return undefined;
    }

    return trade.tradeType === 'buy' ? trade.selectedAccountKey : trade.sendAccountKey;
};

export const selectTradingCoinInfoByCryptoId = createMemoizedSelector(
    [selectTradingCoins, (_: TradingRootState, cryptoId: CryptoId | undefined) => cryptoId],
    (coins, cryptoId) => {
        if (!cryptoId) {
            return undefined;
        }

        return getTradingCoinInfoByCryptoId(coins ?? {}, cryptoId);
    },
);

export const selectTradingCoinSymbolByCryptoId = createMemoizedSelector(
    [selectTradingCoins, (_: TradingRootState, cryptoId: CryptoId | undefined) => cryptoId],
    (coins, cryptoId) => {
        if (cryptoId === undefined) {
            return undefined;
        }

        return getTradingCoinSymbolByCryptoId(coins ?? {}, cryptoId);
    },
);

export const selectTradingPlatformByCryptoId = (
    state: TradingRootState,
    cryptoId: CryptoId | undefined,
) => {
    if (!cryptoId) {
        return undefined;
    }
    const { platforms = {} } = state.wallet.trading.info;

    return getTradingPlatformsInfoByCryptoId(platforms, cryptoId);
};

export const selectTradingSymbolAndContractAddressByCryptoId: (
    state: TradingRootState,
    cryptoId: CryptoId,
) => {
    coinSymbol: NetworkSymbolExtended | undefined;
    contractAddress: string | undefined;
} = createMemoizedSelector(
    [selectTradingCoins, (_: TradingRootState, cryptoId: CryptoId): CryptoId => cryptoId],
    getTradingSymbolAndContractAddressByCryptoId,
);

const getFilteredCryptoIds = (
    supportedCryptoIds: CryptoId[],
    coins: Coins | undefined,
    platforms: Platforms | undefined,
    supportedCoins: readonly NetworkSymbol[],
) => {
    if (!coins || !platforms) {
        return [];
    }

    const supportedCryptoIdSet = new Set<string>(supportedCryptoIds);
    const supportedAddressValidatorSymbols = new Set(supportedCoins);

    return Object.keys(coins)
        .filter((cryptoId): cryptoId is CryptoId => supportedCryptoIdSet.has(cryptoId))
        .filter(cryptoId => cryptoIdToNetwork(cryptoId))
        .filter(cryptoId => {
            const prodCryptoId = testnetToProdCryptoId(cryptoId);
            const nativeCoinSymbol =
                cryptoIdToNetwork(prodCryptoId)?.symbol ??
                getTradingNativeCoinSymbolByCryptoId(platforms, coins, prodCryptoId);

            return (
                nativeCoinSymbol !== undefined &&
                isNetworkSymbol(nativeCoinSymbol) &&
                supportedAddressValidatorSymbols.has(nativeCoinSymbol)
            );
        });
};

export const selectTradingBuySupportedCryptoIds = createNetworkMemoizedSelector(
    [
        selectTradingCoins,
        ({ wallet }) => wallet.trading.info.platforms,
        state =>
            returnStableArrayIfEmpty<CryptoId>(
                selectTradingBuyState(state).buyInfo?.supportedCryptoCurrencies,
            ),
        selectSupportedNetworkSymbols,
    ],
    (coins, platforms, supportedCryptoIds, supportedCoins) =>
        getFilteredCryptoIds(supportedCryptoIds, coins, platforms, supportedCoins),
);

/**
 * Whether the buy catalog lists any provider; one that failed to load lists none.
 */
export const selectHasTradingBuyProviders = (state: TradingRootState) =>
    !!selectTradingBuyState(state).buyInfo?.buyInfo.providers.length;

const selectTradingBuyCryptoIdSet = createMemoizedSelector(
    [(state: TradingRootState) => selectTradingBuyState(state).buyInfo?.supportedCryptoCurrencies],
    (supportedCryptoIds): ReadonlySet<CryptoId> => new Set(supportedCryptoIds),
);

/**
 * The Buy buttons outside the trading section read the buy catalog alone,
 * because the multi-megabyte coin info would only confirm that it lists the network's coin too.
 * Buying stays available until the buy catalog lists its providers.
 */
export const selectIsTradingBuyAvailableForNetworkSymbol = (
    state: TradingRootState,
    networkSymbol: NetworkSymbol,
): boolean =>
    !selectHasTradingBuyProviders(state) ||
    selectTradingBuyCryptoIdSet(state).has(getCryptoId(networkSymbol));

export const selectTradingSellSupportedCryptoIds = createNetworkMemoizedSelector(
    [
        selectTradingCoins,
        ({ wallet }) => wallet.trading.info.platforms,
        state =>
            returnStableArrayIfEmpty<CryptoId>(
                selectTradingSellState(state).sellInfo?.supportedCryptoCurrencies,
            ),
        selectSupportedNetworkSymbols,
    ],
    (coins, platforms, supportedCryptoIds, supportedCoins) =>
        getFilteredCryptoIds(supportedCryptoIds, coins, platforms, supportedCoins),
);

const createExchangeCryptoIdsSelector = (key: 'buyCryptoIds' | 'sellCryptoIds') =>
    createNetworkMemoizedSelector(
        [
            selectTradingCoins,
            ({ wallet }) => wallet.trading.info.platforms,
            state =>
                returnStableArrayIfEmpty<CryptoId>(
                    selectTradingExchangeState(state).exchangeInfo?.[key],
                ),
            selectSupportedNetworkSymbols,
        ],
        (coins, platforms, cryptoIds, supportedCoins) =>
            getFilteredCryptoIds(cryptoIds, coins, platforms, supportedCoins),
    );

export const selectTradingExchangeSellCryptoIds = createExchangeCryptoIdsSelector('sellCryptoIds');
export const selectTradingExchangeBuyCryptoIds = createExchangeCryptoIdsSelector('buyCryptoIds');

export const selectTradingBuyIsLoading = (state: TradingRootState) =>
    selectTradingBuyState(state).isLoading;

export const selectTradingBuyAmountLimits = (state: TradingRootState) =>
    selectTradingBuyState(state).amountLimits;

export const selectTradingBuyQuotes = (state: TradingRootState) =>
    selectTradingBuyState(state).quotes;

export const selectTradingBuyQuotesByPaymentMethod = createMemoizedSelector(
    [
        selectTradingBuyQuotes,
        (_: TradingRootState, paymentMethod: TradingPaymentMethodProps | undefined) =>
            paymentMethod,
    ],
    (quotes, paymentMethod) =>
        returnStableArrayIfEmpty(
            paymentMethod ? getTradingQuotesByPaymentMethod<'buy'>(quotes, paymentMethod) : [],
        ),
);

export const selectTradingBuyOfferQuotes = createMemoizedSelector(
    [selectTradingBuyQuotesByPaymentMethod],
    quotes => returnStableArrayIfEmpty(getTradingQuotesDedupedByProvider(quotes)),
);

export const selectTradingExchangeIsLoading = (state: TradingRootState) =>
    selectTradingExchangeState(state).isLoading;

export const selectTradingExchangeAmountLimits = (state: TradingRootState) =>
    selectTradingExchangeState(state).amountLimits;

export const selectGroupedTradingExchangeQuotes = createMemoizedSelector(
    [selectTradingExchangeQuotes, selectTradingExchangeProviders],
    groupTradingExchangeQuotesProjection,
);

export const selectGroupedExchangeQuotes = createMemoizedSelector(
    [selectTradingExchangeQuotes, selectTradingExchangeProviders],
    groupExchangeQuotesByRateTypeProjection,
);

export const selectTradingExchangeDexQuotes = createMemoizedSelector(
    [selectGroupedTradingExchangeQuotes],
    groupedQuotes => groupedQuotes.dex,
);

export const selectTradingExchangeCexQuotes = createMemoizedSelector(
    [selectTradingExchangeQuotes],
    quotes => returnStableArrayIfEmpty(quotes.filter(quote => !quote.isDex)),
);

export const selectTradingExchangeDexQuoteApprovalPrefetchLoadingQuoteId = (
    state: TradingRootState,
) => selectTradingExchangeState(state).dexQuoteApprovalPrefetchLoadingQuoteId;

export const selectTradingExchangeDexQuoteApprovalPrefetchLoadingByQuoteId = (
    state: TradingRootState,
    quoteId: string | undefined,
) => !!quoteId && selectTradingExchangeDexQuoteApprovalPrefetchLoadingQuoteId(state) === quoteId;

export const selectTradingSellIsLoading = (state: TradingRootState) =>
    selectTradingSellState(state).isLoading;

export const selectTradingSellAmountLimits = (state: TradingRootState) =>
    selectTradingSellState(state).amountLimits;

export const selectTradingSellQuotes = (state: TradingRootState) =>
    selectTradingSellState(state).quotes;

export const selectTradingQuotesByType = (
    state: TradingRootState,
    type: TradingType,
): BuyTrade[] | SellFiatTrade[] | ExchangeTrade[] => {
    switch (type) {
        case 'buy':
            return selectTradingBuyQuotes(state);
        case 'sell':
            return selectTradingSellQuotes(state);
        case 'exchange':
            return selectTradingExchangeQuotes(state);
        default:
            return exhaustive(type);
    }
};

export const selectTradingSellQuotesByPaymentMethod = createMemoizedSelector(
    [
        selectTradingSellQuotes,
        (_: TradingRootState, paymentMethod: TradingPaymentMethodProps | undefined) =>
            paymentMethod,
    ],
    (quotes, paymentMethod) =>
        returnStableArrayIfEmpty(
            paymentMethod ? getTradingQuotesByPaymentMethod<'sell'>(quotes, paymentMethod) : [],
        ),
);

export const selectTradingSellOfferQuotes = createMemoizedSelector(
    [selectTradingSellQuotesByPaymentMethod],
    quotes => returnStableArrayIfEmpty(getTradingQuotesDedupedByProvider(quotes)),
);

type TradingSelectedQuoteFormValues = {
    provider?: string;
    paymentMethod?: TradingPaymentMethodProps;
    exchangeType?: TradingExchangeFormType;
};

const selectedQuoteByFormValuesResolvers: {
    [T in TradingType]: (
        state: TradingRootState,
        formValues: TradingSelectedQuoteFormValues,
    ) => TradingTradeMapProps[T] | undefined;
} = {
    buy: (state, { provider, paymentMethod }) => {
        const quotes = selectTradingBuyQuotesByPaymentMethod(state, paymentMethod);

        return provider === undefined
            ? quotes[0]
            : quotes.find(quote => quote.exchange === provider);
    },
    sell: (state, { provider, paymentMethod }) => {
        const quotes = selectTradingSellQuotesByPaymentMethod(state, paymentMethod);

        return provider === undefined
            ? quotes[0]
            : quotes.find(quote => quote.exchange === provider);
    },
    exchange: (state, { provider, exchangeType }) => {
        const quotes =
            exchangeType === TRADING_EXCHANGE_FORM_DEX
                ? selectTradingExchangeDexQuotes(state)
                : selectTradingExchangeCexQuotes(state);

        return quotes.find(quote => !provider || quote.exchange === provider) ?? quotes[0];
    },
};

export const selectTradingSelectedQuoteByFormValues = <T extends TradingType>(
    state: TradingRootState,
    type: T,
    formValues: TradingSelectedQuoteFormValues,
): TradingTradeMapProps[T] | undefined =>
    selectedQuoteByFormValuesResolvers[type](state, formValues);

type TradingExchangeQuoteToEstimateParams = {
    provider?: string;
    exchangeType?: TradingExchangeFormType;
    sendCryptoId?: CryptoId;
};

export const selectTradingExchangeQuoteToEstimate = (
    state: TradingRootState,
    { provider, exchangeType, sendCryptoId }: TradingExchangeQuoteToEstimateParams,
): ExchangeTrade | undefined => {
    const formQuote = selectTradingSelectedQuoteByFormValues(state, 'exchange', {
        provider,
        exchangeType,
    });

    if (
        exchangeType === TRADING_EXCHANGE_FORM_DEX &&
        requiresErc20Approval(sendCryptoId) &&
        !hasEip712SignDataType(formQuote)
    ) {
        return selectTradingExchangeSelectedQuote(state);
    }

    return formQuote;
};

export const selectTradingExchangeFormStep = (state: TradingRootState) =>
    selectTradingExchangeState(state).formStep;

export const selectTradingSellFormStep = (state: TradingRootState) =>
    selectTradingSellState(state).formStep;

export const selectTradingComposedTransactionInfo = (state: TradingRootState) =>
    state.wallet.trading.composedTransactionInfo;

export const selectTradingDisplayComposedFee = (
    state: TradingRootState,
    quote: ExchangeTrade | undefined,
): string | undefined => {
    const { composed } = state.wallet.trading.composedTransactionInfo;

    return getDisplayNetworkFee(quote, composed?.burnedFee ?? composed?.fee);
};

export const selectIsTradingNetworkFeeMissing = (
    state: TradingRootState,
    quote?: ExchangeTrade,
): boolean => {
    const fee = selectTradingDisplayComposedFee(state, quote);

    return fee === undefined || fee === '';
};

export const selectTradingAccountAccordingActiveSection: (
    state: TradingRootStateWithAccounts,
    activeSection: TradingType,
    selectedAccount: SelectedAccountStatus,
) => Account | undefined = createMemoizedSelectorWithAccounts(
    [
        selectTradingExchange,
        selectTradingSell,
        selectTradingBuy,
        ({ wallet }) => wallet.accounts,
        (_: TradingRootStateWithAccounts, activeSection: TradingType) => activeSection,
        (
            _: TradingRootStateWithAccounts,
            __: TradingType,
            selectedAccount: SelectedAccountStatus,
        ) => selectedAccount,
    ],
    (tradingExchange, tradingSell, tradingBuy, accounts, activeSection, selectedAccount) => {
        const tradingSectionMap = {
            buy: tradingBuy.tradingAccountKey,
            sell: tradingSell.tradingAccountKey,
            exchange: tradingExchange.tradingAccountKey,
        };

        const tradingAccountKey = tradingSectionMap[activeSection];

        const account = tradingAccountKey
            ? accounts.find(acc => acc.key === tradingAccountKey)
            : null;

        return account ?? selectedAccount.account; // TODO: trading - delete selectedAccount and set tradingAccountKey on desktop
    },
);

export const selectValidTradingBuyQuotes = createMemoizedSelector(
    [selectTradingBuyQuotes],
    quotes => {
        if (!quotes) return [];

        return quotes.filter(item => item.rate && item.rate !== 0);
    },
);

export const selectValidTradingSellQuotes = createMemoizedSelector(
    [selectTradingSellQuotes],
    quotes => {
        if (!quotes) return [];

        return quotes.filter(item => item.rate && item.rate !== 0);
    },
);

export const selectTradingBuyQuotesPerPaymentMethod = createMemoizedSelector(
    [selectValidTradingBuyQuotes],
    bestBuyQuotePerPaymentMethodProjection,
);

export const selectTradingSellQuotesPerPaymentMethod = createMemoizedSelector(
    [selectValidTradingSellQuotes],
    bestSellQuotePerPaymentMethodProjection,
);

export const selectTradingBuyPaymentMethods = createMemoizedSelector(
    [selectTradingBuyQuotesPerPaymentMethod],
    quotes =>
        quotes.map(quote => ({
            value: quote.paymentMethod as TradingBuyPaymentMethodProps,
            label: quote.paymentMethodName ?? '',
        })),
);

export const selectTradingSellPaymentMethods = createMemoizedSelector(
    [selectTradingSellQuotesPerPaymentMethod],
    quotes =>
        quotes.map(quote => ({
            value: quote.paymentMethod as TradingSellPaymentMethodProps,
            label: quote.paymentMethodName ?? '',
        })),
);

export const selectTradingQuotesPerPaymentMethodByType = createMemoizedSelector(
    [
        selectTradingBuyQuotesPerPaymentMethod,
        selectTradingSellQuotesPerPaymentMethod,
        (_: TradingRootState, type: TradingType) => type,
    ],
    (buyQuotes, sellQuotes, type): BuyTrade[] | SellFiatTrade[] => {
        switch (type) {
            case 'buy':
                return buyQuotes;
            case 'sell':
                return sellQuotes;
            case 'exchange':
                return [];
            default:
                return exhaustive(type);
        }
    },
);

export const selectTradingPaymentMethodsByType = createMemoizedSelector(
    [
        selectTradingBuyPaymentMethods,
        selectTradingSellPaymentMethods,
        (_: TradingRootState, type: TradingType) => type,
    ],
    (buyPaymentMethods, sellPaymentMethods, type): TradingPaymentMethodListProps[] => {
        switch (type) {
            case 'buy':
                return buyPaymentMethods;
            case 'sell':
                return sellPaymentMethods;
            case 'exchange':
                return [];
            default:
                return exhaustive(type);
        }
    },
);

export const selectTradingSelectedPaymentMethodByType = createMemoizedSelector(
    [
        selectTradingPaymentMethodsByType,
        (
            _: TradingRootState,
            __: TradingType,
            paymentMethod: TradingPaymentMethodProps | undefined,
        ) => paymentMethod,
    ],
    (paymentMethods, paymentMethod): TradingPaymentMethodListProps | undefined =>
        paymentMethods.find(option => option.value === paymentMethod) ?? paymentMethods[0],
);

export const selectTradingBuyAccountKey = (state: TradingRootState) =>
    selectTradingBuyState(state).tradingAccountKey;
export const selectTradingBuyReceiveAccountKey = (state: TradingRootState) =>
    selectTradingBuyState(state).receiveAccountKey;
export const selectTradingBuyReceiveAddress = (state: TradingRootState) =>
    selectTradingBuyState(state).receiveAddress;
export const selectTradingBuyExtraField = (state: TradingRootState) =>
    selectTradingBuyState(state).extraField;

export const selectTradingBuyReceiveAccount = createMemoizedSelectorWithAccounts(
    [selectAccounts, selectTradingBuyReceiveAccountKey],
    (accounts, receiveAccountKey): Account | undefined => {
        if (!receiveAccountKey) {
            return undefined;
        }

        return accounts.find(account => account.key === receiveAccountKey);
    },
);

export const selectTradeApiKeyAccount = (
    state: TradingRootStateWithAccounts,
    activeSection: TradingType,
    selectedAccount: SelectedAccountStatus,
) =>
    activeSection === 'buy'
        ? selectTradingBuyReceiveAccount(state)
        : selectTradingAccountAccordingActiveSection(state, activeSection, selectedAccount);

export const selectTradingExchangeAccountKey = (state: TradingRootState) =>
    selectTradingExchangeState(state).tradingAccountKey;

export const selectTradingExchangeReceiveAccountKey = (state: TradingRootState) =>
    selectTradingExchangeState(state).receiveAccountKey;
export const selectTradingExchangeReceiveAddress = (state: TradingRootState) =>
    selectTradingExchangeState(state).receiveAddress;

export const selectTradingSellAccountKey = (state: TradingRootState) =>
    selectTradingSellState(state).tradingAccountKey;

export const selectTradingAccountKeyByTradeType = createMemoizedSelector(
    [
        selectTradingExchangeAccountKey,
        selectTradingSellAccountKey,
        selectTradingBuyAccountKey,
        (_: TradingRootState, tradeType: TradingType) => tradeType,
    ],
    (exchangeAccountKey, sellAccountKey, buyAccountKey, tradeType) => {
        switch (tradeType) {
            case 'exchange':
                return exchangeAccountKey;
            case 'sell':
                return sellAccountKey;
            case 'buy':
                return buyAccountKey;
            default:
                exhaustive(tradeType, 'Unexpected trade type');
        }
    },
);

export const selectTradingModalAccountKey = (state: TradingRootState) =>
    state.wallet.trading.modalAccountKey;

export const selectTradingPrefilledFromAccount = (state: TradingRootState) =>
    state.wallet.trading.prefilledFromAccount;

export const selectTradingActiveSection = (state: TradingRootState) =>
    state.wallet.trading.activeSection;

export const selectTradingSupportedSymbols = createNetworkMemoizedSelector(
    [
        selectTradingBuySupportedCryptoIds,
        selectTradingExchangeSellCryptoIds,
        selectTradingSellSupportedCryptoIds,
        (_: TradingRootState, type: TradingType) => type,
    ],
    (buyCryptoIds, exchangeCryptoIds, sellCryptoIds, type) => {
        switch (type) {
            case 'buy':
                return buyCryptoIds;
            case 'exchange':
                return exchangeCryptoIds;
            case 'sell':
                return sellCryptoIds;
            default:
                exhaustive(type, 'Unexpected trade type');
        }
    },
);

export const selectTradingExchangeTransactionId = (state: TradingRootState) =>
    selectTradingExchangeState(state).transactionId;

export const selectTradingSellTransactionId = (state: TradingRootState) =>
    selectTradingSellState(state).transactionId;

export const selectTradingSellActiveTrade = (
    state: TradingRootState,
): TradingTransactionSell | undefined => {
    const transactionId = selectTradingSellTransactionId(state);

    return selectTradingTrades(state).find(
        (trade): trade is TradingTransactionSell =>
            trade.tradeType === 'sell' && trade.key === transactionId,
    );
};

export const selectTradingExchangeActiveTrade = (
    state: TradingRootState,
): TradingTransactionExchange | undefined => {
    const transactionId = selectTradingExchangeTransactionId(state);

    return selectTradingTrades(state).find(
        (trade): trade is TradingTransactionExchange =>
            trade.tradeType === 'exchange' &&
            !!transactionId &&
            trade.data.orderId === transactionId,
    );
};

const selectPreferredTradingAccount = (
    state: TradingFormAccountRootState,
    tradingType: TradingType,
) => {
    const accountKey = selectTradingAccountKeyByTradeType(state, tradingType);
    const prefilled = selectTradingPrefilledFromAccount(state);

    return selectAccountByKey(state, accountKey ?? prefilled.key);
};

/*
 * Selects the most suitable account for trading forms.
 *
 * Eligibility (per isAccountEligibleForTrade):
 * - buy: any account is eligible.
 * - native cryptoId (or none): positive native balance OR any non-hidden token with balance.
 * - specific token cryptoId (prefilled): that token must have a positive balance.
 *
 * Selection priority:
 * 1) Preferred account (selected trading account key OR prefilled.key) if eligible.
 * 2) First account with the same symbol as the preferred account that is eligible.
 * 3) Default symbol account (USDT network for exchange, otherwise TRADING_DEFAULT_CRYPTO_CURRENCY):
 *    the first eligible one, otherwise the first one regardless of balance.
 * 4) buy: first visible account — buy always needs an account and cannot render empty.
 * 5) Otherwise undefined — no account of the default symbol exists, the form renders empty.
 */
export const selectTradingFormAccount = createMemoizedFormAccountSelector(
    [
        (
            state: TradingFormAccountRootState,
            _tradingType: TradingType,
            deviceKey: DeviceKey | undefined,
        ) => selectVisibleDeviceAccounts(state, deviceKey),
        selectTokenDefinitions,
        selectTradingPrefilledFromAccount,
        selectPreferredTradingAccount,
        (_state: TradingFormAccountRootState, tradingType: TradingType) => tradingType,
    ],
    (
        visibleDeviceAccounts,
        tokenDefinitions,
        prefilled,
        preferredAccount,
        tradingType,
    ): Account | undefined => {
        const eligibilityCryptoId = prefilled.key ? prefilled.cryptoId : undefined;

        const isEligible = (account: Account, cryptoId?: CryptoId) =>
            isAccountEligibleForTrade(account, tradingType, tokenDefinitions, cryptoId);

        if (preferredAccount && isEligible(preferredAccount, eligibilityCryptoId)) {
            return preferredAccount;
        }

        const sameSymbolAccount = visibleDeviceAccounts.find(
            account =>
                account.symbol === preferredAccount?.symbol &&
                isEligible(account, eligibilityCryptoId),
        );

        if (sameSymbolAccount) {
            return sameSymbolAccount;
        }

        const defaultSymbol =
            tradingType === 'exchange'
                ? cryptoIdToNetworkSymbol(TRADING_EXCHANGE_DEFAULT_SEND_CRYPTO_ID)
                : TRADING_DEFAULT_CRYPTO_CURRENCY;
        const defaultSymbolAccounts = visibleDeviceAccounts.filter(
            account => account.symbol === defaultSymbol,
        );

        return (
            defaultSymbolAccounts.find(account => isEligible(account)) ??
            defaultSymbolAccounts[0] ??
            (tradingType === 'buy' ? visibleDeviceAccounts[0] : undefined)
        );
    },
);

export const selectTradingFormCryptoId = createMemoizedFormAccountSelector(
    [
        selectTradingFormAccount,
        selectTradingPrefilledFromAccount,
        (_state: TradingFormAccountRootState, tradingType: TradingType) => tradingType,
    ],
    (account, prefilled, tradingType): CryptoId | undefined => {
        if (!account) {
            return undefined;
        }

        if (prefilled.key && prefilled.cryptoId && account.key === prefilled.key) {
            return prefilled.cryptoId;
        }

        if (
            tradingType === 'exchange' &&
            !prefilled.key &&
            !prefilled.cryptoId &&
            account.symbol === cryptoIdToNetworkSymbol(TRADING_EXCHANGE_DEFAULT_SEND_CRYPTO_ID)
        ) {
            return TRADING_EXCHANGE_DEFAULT_SEND_CRYPTO_ID;
        }

        return (getNetwork(account.symbol).tradeCryptoId ?? 'bitcoin') as CryptoId;
    },
);

const selectTradingActiveTradeSendAccount = (
    state: TradingFormAccountRootState,
    tradingType: TradingType,
) => {
    switch (tradingType) {
        case 'sell':
            return selectAccountByKey(state, selectTradingSellActiveTrade(state)?.sendAccountKey);
        case 'exchange':
            return selectAccountByKey(
                state,
                selectTradingExchangeActiveTrade(state)?.sendAccountKey,
            );
        case 'buy':
            return undefined;
        default:
            return exhaustive(tradingType);
    }
};

export const selectTradingSendAccount = createMemoizedFormAccountSelector(
    [selectTradingActiveTradeSendAccount, selectTradingFormAccount],
    (tradeSendAccount, formAccount) => tradeSendAccount ?? formAccount,
);

const selectTradingExchangeSendAccountTransactions = (
    state: TradingFormAccountRootState & TransactionsRootState,
    deviceKey: DeviceKey | undefined,
) =>
    selectAccountTransactions(
        state,
        selectTradingSendAccount(state, 'exchange', deviceKey)?.key ?? null,
    );

export const selectTradingExchangePendingApprovalTxid =
    createMemoizedFormAccountTransactionsSelector(
        [selectTradingExchangeSendAccountTransactions, selectTradingExchangeSelectedQuote],
        findPendingApprovalTxid,
    );

export const selectTradingExchangeApprovalFlowSteps = createMemoizedFormAccountTransactionsSelector(
    [
        selectTradingExchangeApprovalFlow,
        selectTradingExchangeSelectedQuote,
        selectTradingExchangeSendAccountTransactions,
        selectTradingExchangePendingApprovalTxid,
        (
            state: TradingFormAccountRootState & TransactionsRootState,
            deviceKey: DeviceKey | undefined,
        ) =>
            selectTradingExchangeSelectedQuoteAllowance(
                state,
                selectTradingSendAccount(state, 'exchange', deviceKey)?.key,
            ),
    ],
    (approvalFlow, selectedQuote, transactions, pendingApprovalTxid, allowance) =>
        getApprovalFlowStepStatuses({
            steps: approvalFlow?.steps ?? [],
            quote: selectedQuote,
            sentTxids: approvalFlow?.sentTxids ?? {},
            transactions,
            hasPendingApprovalTx: !!pendingApprovalTxid,
            currentAllowance: allowance?.amount,
        }),
);

export const selectSelectedTradingAsset = createMemoizedFormAccountSelector(
    [selectTradingSendAccount, selectTradingFormCryptoId],
    (account, cryptoId): SelectedTradingAsset | undefined => {
        if (!account || !cryptoId) {
            return undefined;
        }

        return {
            symbol: account.symbol,
            decimals: getNetwork(account.symbol).decimals,
            balance: account.balance,
            formattedBalance: account.formattedBalance,
            tokens: account.tokens,
            cryptoId,
            isToken: !!cryptoIdToNetworkSymbolAndContractAddress(cryptoId).contractAddress,
        };
    },
);

export const selectTradingBuyTransactionId = (state: TradingRootState) =>
    selectTradingBuyState(state).transactionId;

export const selectTradingVerifiedAddress = (state: TradingRootState) =>
    state.wallet.trading.verifiedAddress;

export const selectTradingIsSlip24Allowed = createMemoizedDeviceSelector(
    [
        (state: DeviceRootState, account: Account | undefined | null) =>
            selectDeviceUnavailableCapabilities(
                state,
                selectDeviceKeyByStaticSessionId(state, account?.deviceState),
            ),
        (state: DeviceRootState, account: Account | undefined | null) =>
            selectDeviceFirmwareVersion(
                state,
                selectDeviceKeyByStaticSessionId(state, account?.deviceState),
            ),
        (_: DeviceRootState, account: Account | undefined | null) => account,
        (_: DeviceRootState, __: Account | undefined | null, isSlip24Active: boolean) =>
            isSlip24Active,
    ],
    (unavailableCapabilities, firmwareVersion, account, isSlip24Active) => {
        if (!account) {
            return false;
        }

        const isFirmwareVersionSlip24Compatible =
            !unavailableCapabilities?.['slip24'] &&
            !!firmwareVersion &&
            versionUtils.isNewerOrEqual(firmwareVersion, TRADING_SLIP24_MIN_FIRMWARE_VERSION);
        const isNetworkSupported = TRADING_SLIP24_SUPPORTED_NETWORK_TYPES.includes(
            account.networkType,
        );

        return isSlip24Active && isFirmwareVersionSlip24Compatible && isNetworkSupported;
    },
);

export const selectTradingIsSlip24SellAllowed = (
    state: DeviceRootState,
    account: Account | undefined | null,
    isSlip24Active: boolean,
) => {
    const firmwareVersion = selectDeviceFirmwareVersion(
        state,
        selectDeviceKeyByStaticSessionId(state, account?.deviceState),
    );

    return (
        selectTradingIsSlip24Allowed(state, account, isSlip24Active) &&
        !!firmwareVersion &&
        versionUtils.isNewerOrEqual(firmwareVersion, TRADING_SLIP24_SELL_MIN_FIRMWARE_VERSION)
    );
};

export const selectTradingDetailData = createMemoizedSelector(
    [
        selectTradingBuyInfo,
        selectTradingSellInfo,
        selectTradingExchangeInfo,
        selectTradingBuyTransactionId,
        selectTradingSellTransactionId,
        selectTradingExchangeTransactionId,
        selectTradingTrades,
        (_: TradingRootState, tradeType: TradingType) => tradeType,
    ],
    (
        buyInfo,
        sellInfo,
        exchangeInfo,
        buyTransactionId,
        sellTransactionId,
        exchangeTransactionId,
        trades,
        tradeType,
    ) => {
        const infos = {
            buy: buyInfo,
            sell: sellInfo,
            exchange: exchangeInfo,
        };
        const transactionIds = {
            buy: buyTransactionId,
            sell: sellTransactionId,
            exchange: exchangeTransactionId,
        };
        const info = infos[tradeType];
        const transactionId = transactionIds[tradeType];

        const trade = trades.find(
            t =>
                t.tradeType === tradeType &&
                (t.key == transactionId ||
                    (tradeType === 'buy' &&
                        isBuyTrade(t.data) &&
                        t.data?.originalPaymentId === transactionId)),
        );

        return {
            transactionId,
            info,
            trade,
        };
    },
);

export const selectTradingBuyLastErrorMessage = (state: TradingRootState) =>
    selectTradingBuyState(state).lastErrorMessage;

export const selectTradingExchangeLastErrorMessage = (state: TradingRootState) =>
    selectTradingExchangeState(state).lastErrorMessage;

export const selectTradingSellLastErrorMessage = (state: TradingRootState) =>
    selectTradingSellState(state).lastErrorMessage;

export const selectTradingLastErrorMessageByTradeType = (
    state: TradingRootState,
    tradingType: TradingType,
) => {
    switch (tradingType) {
        case 'buy':
            return selectTradingBuyLastErrorMessage(state);

        case 'exchange':
            return selectTradingExchangeLastErrorMessage(state);

        case 'sell':
            return selectTradingSellLastErrorMessage(state);

        default:
            exhaustive(tradingType, 'Unexpected trade type');
    }
};

export const selectTradingProviderMetadata = (state: TradingRootState) =>
    state.wallet.trading.currentProviderMetadata;

export const selectTradingQuoteRefetchingState = (state: TradingRootState) =>
    state.wallet.trading.quoteRefetchingState;

export const selectTradingQuoteRefetchingStatus = (state: TradingRootState) =>
    selectTradingQuoteRefetchingState(state).status;

export const selectTradingQuoteLastFetchTimestamp = (state: TradingRootState) =>
    selectTradingQuoteRefetchingState(state).lastFetchTimestamp;
