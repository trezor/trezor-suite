import { A, F, pipe } from '@mobily/ts-belt';

import {
    type TokenDefinitionsRootState,
    type TokenDefinitionsState,
    getSimpleCoinDefinitionsByNetwork,
    isTokenDefinitionKnown,
    selectAreCoinDefinitionsLoaded,
    selectTokenDefinitions,
} from '@suite-common/token-definitions';
import { type TokenAddress, toTokenAddress } from '@suite-common/tokens';
import { getNetworkFeatures } from '@suite-common/wallet-config';
import {
    type Account,
    type BaseCurrencyAmount,
    type CryptoBaseCurrencyPair,
    type CurrentRatesByKey,
    type Rate,
    type RateTypeWithoutHistoric,
    type RatesByKey,
    type RatesByTimestamps,
    type TickerId,
    type Timestamp,
} from '@suite-common/wallet-types';
import {
    type AmountUnit,
    getFiatRateKey,
    getFiatRateKeyFromTicker,
    isTestnet,
    roundTimestampToNearestPastHour,
    toFiatCurrency,
} from '@suite-common/wallet-utils';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createWeakMapSelector, weakMapMemoize } from '@trezor/redux-utils';
import { BigNumber, createStableBigNumbers } from '@trezor/utils';

import { MAX_AGE } from './fiatRatesConstants';
import { type FiatRatesRootState } from './fiatRatesTypes';
import { type AccountsRootState } from '../accounts/accountsReducer';
import { selectAccounts } from '../accounts/accountsSelectors';
import {
    type WalletSettingsRootState,
    selectBaseCurrency,
} from '../settings/walletSettingsReducer';

const createMemoizedSelector = createWeakMapSelector.withTypes<FiatRatesRootState>();

export const createStableFiatRateKeys = weakMapMemoize(
    (...fiatRateKeys: CryptoBaseCurrencyPair[]) => fiatRateKeys,
);

export const createStableTickerId = weakMapMemoize(
    (symbol: NetworkSymbol, tokenAddress?: TokenAddress): TickerId =>
        tokenAddress ? { symbol, tokenAddress } : { symbol },
);

export const createStableTickerIds = weakMapMemoize((...tickers: TickerId[]) => tickers);

const createStableRatesByKey = weakMapMemoize(
    (fiatRateKeys: CryptoBaseCurrencyPair[], ...rates: (Rate | undefined)[]): RatesByKey =>
        fiatRateKeys.reduce<RatesByKey>((ratesByKey, fiatRateKey, index) => {
            const rate = rates[index];
            if (rate) {
                ratesByKey[fiatRateKey] = rate;
            }

            return ratesByKey;
        }, {}),
);

export const selectCurrentFiatRates = (state: FiatRatesRootState): CurrentRatesByKey | undefined =>
    state.wallet.fiat?.['current'];

const getRatesByLowerCasedKey = weakMapMemoize(
    (currentFiatRates: RatesByKey) =>
        new Map(Object.entries(currentFiatRates).map(([key, rate]) => [key.toLowerCase(), rate])),
);

const getCurrentFiatRate = (
    currentFiatRates: RatesByKey | undefined,
    fiatRateKey: CryptoBaseCurrencyPair,
): Rate | undefined => {
    if (!currentFiatRates) {
        return undefined;
    }

    return (
        currentFiatRates[fiatRateKey] ??
        getRatesByLowerCasedKey(currentFiatRates).get(fiatRateKey.toLowerCase())
    );
};

export const selectCurrentFiatRatesByFiatRateKeys = createMemoizedSelector(
    [
        selectCurrentFiatRates,
        (_state: FiatRatesRootState, fiatRateKeys: readonly CryptoBaseCurrencyPair[]) =>
            fiatRateKeys,
    ],
    (currentFiatRates, fiatRateKeys): RatesByKey =>
        createStableRatesByKey(
            createStableFiatRateKeys(...fiatRateKeys),
            ...fiatRateKeys.map(fiatRateKey => getCurrentFiatRate(currentFiatRates, fiatRateKey)),
        ),
);

export const selectCurrentFiatRateByKey = (
    state: FiatRatesRootState,
    fiatRateKey: CryptoBaseCurrencyPair,
): Rate | undefined => getCurrentFiatRate(selectCurrentFiatRates(state), fiatRateKey);

export const selectLastWeekFiatRates = (state: FiatRatesRootState): RatesByKey | undefined =>
    state.wallet.fiat?.['lastWeek'];

export const selectHistoricFiatRates = (state: FiatRatesRootState): RatesByTimestamps =>
    state.wallet.fiat.historic;

export const selectFiatRatesByFiatRateKey = (
    state: FiatRatesRootState,
    fiatRateKey: CryptoBaseCurrencyPair,
    rateType: RateTypeWithoutHistoric = 'current',
): Rate | undefined => state.wallet.fiat?.[rateType]?.[fiatRateKey];

export const selectFiatRateByAsset = (
    state: FiatRatesRootState & WalletSettingsRootState,
    networkSymbol: NetworkSymbol,
    tokenAddress?: TokenAddress,
    rateType?: RateTypeWithoutHistoric,
): Rate | undefined =>
    selectFiatRatesByFiatRateKey(
        state,
        getFiatRateKey(networkSymbol, selectBaseCurrency(state), tokenAddress),
        rateType,
    );

const getStableFiatAmount = createStableBigNumbers<BaseCurrencyAmount>();

export const selectFiatFromCryptoValue = (
    state: FiatRatesRootState & WalletSettingsRootState,
    amount: string | AmountUnit,
    networkSymbol: NetworkSymbol,
    tokenAddress?: TokenAddress,
    rateType?: RateTypeWithoutHistoric,
): BaseCurrencyAmount | null => {
    const rate = selectFiatRateByAsset(state, networkSymbol, tokenAddress, rateType)?.rate;
    const fiatAmount = toFiatCurrency({ amount, rate });

    return fiatAmount === null ? null : getStableFiatAmount(fiatAmount);
};

export const selectHistoricFiatRatesByTimestamp = (
    state: FiatRatesRootState,
    fiatRateKey: CryptoBaseCurrencyPair,
    timestamp: Timestamp | undefined,
): number | undefined => {
    if (timestamp === undefined) return undefined;

    const roundedTimestamp = roundTimestampToNearestPastHour(timestamp);

    return state.wallet.fiat?.['historic']?.[fiatRateKey]?.[roundedTimestamp];
};

export const selectIsFiatRateLoading = (
    state: FiatRatesRootState,
    fiatRateKey: CryptoBaseCurrencyPair,
    rateType: RateTypeWithoutHistoric = 'current',
) => {
    const currentRate = selectFiatRatesByFiatRateKey(state, fiatRateKey, rateType);

    return currentRate?.isLoading ?? false;
};

export const selectIsTickerLoading = (
    state: FiatRatesRootState,
    ticker: TickerId,
    fiatCurrency: BaseCurrencyCode,
    rateType: RateTypeWithoutHistoric = 'current',
) => {
    const fiatRateKey = getFiatRateKeyFromTicker(ticker, fiatCurrency);

    return selectIsFiatRateLoading(state, fiatRateKey, rateType);
};

export const selectShouldUpdateFiatRate = (
    state: FiatRatesRootState,
    currentTimestamp: Timestamp,
    fiatRateKey: CryptoBaseCurrencyPair,
    rateType: RateTypeWithoutHistoric = 'current',
) => {
    const currentRate = selectFiatRatesByFiatRateKey(state, fiatRateKey, rateType);

    if (!currentRate) {
        return true;
    }

    const { lastSuccessfulFetchTimestamp } = currentRate;

    return currentTimestamp - lastSuccessfulFetchTimestamp > MAX_AGE[rateType];
};

const isTokenFiatRateAllowed = (
    tokenDefinitions: TokenDefinitionsState | undefined,
    symbol: NetworkSymbol,
    tokenAddress: TokenAddress,
) =>
    !getNetworkFeatures(symbol).includes('coin-definitions') ||
    (!!tokenAddress &&
        !!isTokenDefinitionKnown(
            tokenDefinitions
                ? getSimpleCoinDefinitionsByNetwork(tokenDefinitions, symbol)
                : undefined,
            symbol,
            tokenAddress,
        ));

export const selectIsTokenFiatRateAllowed = (
    state: TokenDefinitionsRootState,
    symbol: NetworkSymbol,
    tokenAddress: TokenAddress,
) => isTokenFiatRateAllowed(selectTokenDefinitions(state), symbol, tokenAddress);

// Until the token definitions load (mobile does not persist them), a known token can't be told apart
// from an unknown one, so its rate counts as pending rather than disallowed.
export const selectIsTokenFiatRateDisallowed = (
    state: TokenDefinitionsRootState,
    symbol: NetworkSymbol,
    tokenAddress: TokenAddress | undefined,
) => {
    if (tokenAddress === undefined) return false;
    if (isTestnet(symbol)) return true;

    return (
        selectAreCoinDefinitionsLoaded(state, symbol) &&
        !selectIsTokenFiatRateAllowed(state, symbol, tokenAddress)
    );
};

const hasPositiveBalance = (balance: string | undefined): boolean => {
    if (!balance || balance === '0') return false;

    return new BigNumber(balance).gt(0);
};

const getTickersFromAccount = (
    account: Account,
    tokenDefinitions: TokenDefinitionsState | undefined,
): TickerId[] => {
    const tickers: TickerId[] = [{ symbol: account.symbol }];
    const seenTokenAddresses = new Set<TokenAddress>();

    for (const token of account.tokens ?? []) {
        if (!hasPositiveBalance(token.balance)) continue;

        const tokenAddress = toTokenAddress(token.contract);
        if (seenTokenAddresses.has(tokenAddress)) continue;
        if (!isTokenFiatRateAllowed(tokenDefinitions, account.symbol, tokenAddress)) continue;

        seenTokenAddresses.add(tokenAddress);
        tickers.push({
            symbol: account.symbol,
            tokenAddress,
            protocols: token.protocols,
        });
    }

    return tickers;
};

// Use accounts of all remembered devices/wallets, not just the selected one, so that
// token fiat rates are fetched for every wallet. Otherwise tokens that exist only on a
// non-selected wallet (e.g. a passphrase wallet) never get a rate fetched on launch.
export const selectTickerFromAccounts = createWeakMapSelector(
    [selectAccounts, selectTokenDefinitions],
    (accounts, tokenDefinitions): TickerId[] =>
        pipe(
            accounts,
            A.map(account => getTickersFromAccount(account, tokenDefinitions)),
            A.flat,
            A.uniqBy(ticker =>
                ticker.tokenAddress ? `${ticker.symbol}-${ticker.tokenAddress}` : ticker.symbol,
            ),
            A.sortBy(ticker => (ticker.tokenAddress ? 1 : 0)),
            F.toMutable,
        ),
);

const filterTickersToBeUpdated = (
    state: FiatRatesRootState,
    tickers: readonly TickerId[],
    currentTimestamp: Timestamp,
    fiatCurrency: BaseCurrencyCode,
    rateType: RateTypeWithoutHistoric,
): TickerId[] =>
    tickers.filter(ticker => {
        if (isTestnet(ticker.symbol)) return false;

        const fiatRateKey = getFiatRateKeyFromTicker(ticker, fiatCurrency);

        return (
            selectShouldUpdateFiatRate(state, currentTimestamp, fiatRateKey, rateType) &&
            !selectIsFiatRateLoading(state, fiatRateKey, rateType)
        );
    });

export const selectTickersToBeUpdated = (
    state: FiatRatesRootState & TokenDefinitionsRootState & AccountsRootState,
    currentTimestamp: Timestamp,
    fiatCurrency: BaseCurrencyCode,
    rateType: RateTypeWithoutHistoric,
): TickerId[] =>
    filterTickersToBeUpdated(
        state,
        selectTickerFromAccounts(state),
        currentTimestamp,
        fiatCurrency,
        rateType,
    );

export const selectAccountTickersToBeUpdated = (
    state: FiatRatesRootState & TokenDefinitionsRootState,
    account: Account,
    currentTimestamp: Timestamp,
    fiatCurrency: BaseCurrencyCode,
    rateType: RateTypeWithoutHistoric,
): TickerId[] =>
    filterTickersToBeUpdated(
        state,
        getTickersFromAccount(account, selectTokenDefinitions(state)),
        currentTimestamp,
        fiatCurrency,
        rateType,
    );
