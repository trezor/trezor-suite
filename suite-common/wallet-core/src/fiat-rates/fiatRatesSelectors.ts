import { A, F, pipe } from '@mobily/ts-belt';

import {
    type TokenDefinitionsRootState,
    selectAreCoinDefinitionsLoaded,
    selectIsSpecificCoinDefinitionKnown,
} from '@suite-common/token-definitions';
import { type TokenAddress } from '@suite-common/tokens';
import { type NetworkSymbol, getNetworkFeatures } from '@suite-common/wallet-config';
import {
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

export type FiatRateForDisplayParams = {
    symbol: NetworkSymbol;
    tokenAddress?: TokenAddress;
    rateType?: RateTypeWithoutHistoric;
    historicRate?: number;
    useHistoricRate?: boolean;
    withStatus?: boolean;
    withTimestamp?: boolean;
};

export type FiatRateForDisplay = {
    rate: number | undefined;
    isLoading: boolean;
    hasError: boolean;
    lastTickerTimestamp: Timestamp | undefined;
};

/**
 * Only the fields a fiat value shows, as primitives: compare the result with `shallowEqual`
 * so fetches that leave them unchanged (isLoading, timestamps) don't re-render.
 * Historic values take `historicRate`; status and timestamp are filled only when asked for.
 */
export const selectFiatRateForDisplay = (
    state: FiatRatesRootState & WalletSettingsRootState,
    {
        symbol,
        tokenAddress,
        rateType,
        historicRate,
        useHistoricRate,
        withStatus,
        withTimestamp,
    }: FiatRateForDisplayParams,
): FiatRateForDisplay => {
    const entry = selectFiatRateByAsset(state, symbol, tokenAddress, rateType);

    return {
        rate: useHistoricRate ? historicRate : entry?.rate,
        isLoading: !!withStatus && !!entry?.isLoading,
        hasError: !!withStatus && !!entry?.error,
        lastTickerTimestamp:
            withTimestamp && !historicRate ? entry?.lastTickerTimestamp : undefined,
    };
};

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

export const selectIsTokenFiatRateAllowed = (
    state: TokenDefinitionsRootState,
    symbol: NetworkSymbol,
    tokenAddress: TokenAddress,
) =>
    !getNetworkFeatures(symbol).includes('coin-definitions') ||
    selectIsSpecificCoinDefinitionKnown(state, symbol, tokenAddress);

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

export const selectTickerFromAccounts = (
    state: FiatRatesRootState & TokenDefinitionsRootState & AccountsRootState,
): TickerId[] => {
    // Use accounts of all remembered devices/wallets, not just the selected one, so that
    // token fiat rates are fetched for every wallet. Otherwise tokens that exist only on a
    // non-selected wallet (e.g. a passphrase wallet) never get a rate fetched on launch.
    const accounts = selectAccounts(state);

    return pipe(
        accounts,
        A.map((account): TickerId[] => [
            {
                symbol: account.symbol,
            },
            ...(account.tokens || [])
                .filter(token => new BigNumber(token.balance ?? '0').gt(0))
                .map(
                    token =>
                        ({
                            symbol: account.symbol,
                            tokenAddress: token.contract as TokenAddress,
                            protocols: token.protocols,
                        }) satisfies TickerId,
                ),
        ]),
        A.flat,
        A.filter(
            ticker =>
                !ticker.tokenAddress ||
                selectIsTokenFiatRateAllowed(state, ticker.symbol, ticker.tokenAddress),
        ),
        A.uniqBy(ticker =>
            ticker.tokenAddress ? `${ticker.symbol}-${ticker.tokenAddress}` : ticker.symbol,
        ),
        A.sortBy(ticker => (ticker.tokenAddress ? 1 : 0)),
        F.toMutable,
    );
};

export const selectTickersToBeUpdated = (
    state: FiatRatesRootState & TokenDefinitionsRootState & AccountsRootState,
    currentTimestamp: Timestamp,
    fiatCurrency: BaseCurrencyCode,
    rateType: RateTypeWithoutHistoric,
): TickerId[] => {
    const tickers = selectTickerFromAccounts(state);

    return tickers.filter(ticker => {
        const fiatRateKey = getFiatRateKeyFromTicker(ticker, fiatCurrency);

        return (
            selectShouldUpdateFiatRate(state, currentTimestamp, fiatRateKey, rateType) &&
            !selectIsTickerLoading(state, ticker, fiatCurrency, rateType)
        );
    });
};
