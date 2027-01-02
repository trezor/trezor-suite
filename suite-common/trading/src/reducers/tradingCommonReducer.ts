import { type PayloadAction, createSlice } from '@reduxjs/toolkit';
import { type CryptoId, type ProviderMetadata } from 'invity-api';

import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { type FeeLevel } from '@trezor/connect';
import { type PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';

import { type TradingTransaction, type TradingType, type TradingVerifiedAddress } from '../types';
import { type TradingBuyState, buyInitialState } from './buyReducer';
import { TRADING_PREFIX } from '../constants';
import { type TradingExchangeState, exchangeInitialState } from './exchangeReducer';
import { type TradingSellState, sellInitialState } from './sellReducer';

export type TradingComposedTransactionInfo = {
    composed?: Pick<
        PrecomposedTransactionFinal,
        | 'fee'
        | 'feePerByte'
        | 'feeLimit'
        | 'estimatedFeeLimit'
        | 'maxFeePerGas'
        | 'maxPriorityFeePerGas'
        | 'token'
        | 'accountActivationFee'
        | 'burnedFee'
    > &
        Partial<Pick<PrecomposedTransactionFinal, 'bytes'>>;
    selectedFee?: FeeLevel['label'];
};

export type TradingPrefilledFromAccount = {
    cryptoId: CryptoId | undefined;
    key: AccountKey | undefined;
};

// Maximum number of refetch attempts before the interval automatically stops
export const REFETCH_QUOTES_MAX_COUNT = 40;

export type QuoteRefetchingState = {
    remainingRefetches: number;
    lastFetchTimestamp: number | undefined;
    status: 'running' | 'stopped';
};

export type TradingState = {
    buy: TradingBuyState;
    exchange: TradingExchangeState;
    sell: TradingSellState;
    composedTransactionInfo: TradingComposedTransactionInfo;
    trades: TradingTransaction[];
    modalAccountKey: AccountKey | undefined;
    activeSection: TradingType;
    prefilledFromAccount: TradingPrefilledFromAccount;
    verifiedAddress: TradingVerifiedAddress;
    currentProviderMetadata?: ProviderMetadata;
    quoteRefetchingState: QuoteRefetchingState;
    tradeApiInstallSalt: string | undefined;
};

export type TradingRootState = {
    wallet: {
        trading: TradingState;
    };
};

export const initialState: TradingState = {
    buy: buyInitialState,
    exchange: exchangeInitialState,
    sell: sellInitialState,
    composedTransactionInfo: {},
    trades: [],
    modalAccountKey: undefined,
    activeSection: 'buy',
    prefilledFromAccount: {
        cryptoId: undefined,
        key: undefined,
    },
    verifiedAddress: undefined,
    quoteRefetchingState: {
        remainingRefetches: REFETCH_QUOTES_MAX_COUNT,
        lastFetchTimestamp: undefined,
        status: 'stopped',
    },
    tradeApiInstallSalt: undefined,
};

// The server doesn't have to return the transaction ID, or it can return a different one.
const keepSellTxid = (trades: TradingTransaction[], savedTrade: TradingTransaction | undefined) =>
    savedTrade?.tradeType === 'sell' && savedTrade.data.txid
        ? trades.map(trade =>
              trade.tradeType === 'sell' && trade.key === savedTrade.key
                  ? { ...trade, data: { ...trade.data, txid: savedTrade.data.txid } }
                  : trade,
          )
        : trades;

const tradingCommonSlice = createSlice({
    name: TRADING_PREFIX,
    initialState,
    reducers: {
        saveComposedTransactionInfo(
            state: TradingState,
            action: PayloadAction<TradingComposedTransactionInfo>,
        ) {
            state.composedTransactionInfo = action.payload;
        },

        saveTrade(state: TradingState, action: PayloadAction<TradingTransaction>) {
            if (action.payload.key) {
                const apiKey =
                    state.trades.find(t => t.key === action.payload.key)?.apiKey ??
                    action.payload.apiKey;
                const trades = state.trades.filter(t => t.key !== action.payload.key);
                trades.push(apiKey ? { ...action.payload, apiKey } : action.payload);

                state.trades = keepSellTxid(
                    trades,
                    state.trades.find(t => t.key === action.payload.key),
                );
            }
        },
        setModalAccountKey(state: TradingState, action: PayloadAction<AccountKey | undefined>) {
            state.modalAccountKey = action.payload;
        },
        setTradingActiveSection(state: TradingState, action: PayloadAction<TradingType>) {
            state.activeSection = action.payload;
        },
        bindTradingAccount(
            state: TradingState,
            action: PayloadAction<{ type: TradingType; accountKey: Account['key'] }>,
        ) {
            const { type, accountKey } = action.payload;
            const section = state[type];

            if (section.tradingAccountKey !== accountKey) {
                section.quotes = [];
                section.quotesRequest = undefined;
                if ('formValues' in section) {
                    section.formValues = undefined;
                }
                section.selectedQuote = undefined;
                section.amountLimits = undefined;
            }
            section.tradingAccountKey = accountKey;
            section.transactionId = undefined;
            if (type === 'buy') {
                state.buy.receiveAccountKey = accountKey;
            }
            state.activeSection = type;
        },
        setTradingFromPrefilledAccount(
            state: TradingState,
            action: PayloadAction<TradingPrefilledFromAccount>,
        ) {
            state.prefilledFromAccount.cryptoId = action.payload.cryptoId;
            state.prefilledFromAccount.key = action.payload.key;
        },
        setVerifiedAddress(state: TradingState, action: PayloadAction<TradingVerifiedAddress>) {
            state.verifiedAddress = action.payload;
        },
        setCurrentProviderMetadata: (
            state: TradingState,
            { payload }: PayloadAction<ProviderMetadata | undefined>,
        ) => {
            state.currentProviderMetadata = payload;
        },
        stopRefetchQuotes: (state: TradingState) => {
            state.quoteRefetchingState.status = 'stopped';
            state.quoteRefetchingState.remainingRefetches = REFETCH_QUOTES_MAX_COUNT;
            state.quoteRefetchingState.lastFetchTimestamp = undefined;
        },
        setRefetchQuotesTimestamp: (
            state: TradingState,
            { payload }: PayloadAction<QuoteRefetchingState['lastFetchTimestamp']>,
        ) => {
            state.quoteRefetchingState.remainingRefetches -= 1;
            state.quoteRefetchingState.status =
                state.quoteRefetchingState.remainingRefetches <= 0 ? 'stopped' : 'running';
            state.quoteRefetchingState.lastFetchTimestamp = payload;
        },
        setTradeApiInstallSalt: (state: TradingState, { payload }: PayloadAction<string>) => {
            state.tradeApiInstallSalt = payload;
        },
    },
});

export const tradingCommonReducer = tradingCommonSlice.reducer;
export const tradingActions = tradingCommonSlice.actions;
