import { type CryptoId } from 'invity-api';

import { CSV_NEWLINE, CSV_SEPARATOR, sanitizeCsvValue } from '@trezor/utils';

import { getTradeOperationData } from './tradeOperationUtils';
import { type TradingBuyCatalog } from '../queries/catalogs/useTradingBuyCatalogQuery';
import { type TradingSellCatalog } from '../queries/catalogs/useTradingSellCatalogQuery';
import { type TradingRootState } from '../reducers/tradingCommonReducer';
import {
    selectTradingCoinSymbolByCryptoId,
    selectTradingProviderCompanyName,
} from '../selectors/tradingSelectors';
import { type TradingTransaction, type TradingType } from '../types';
import { cryptoIdToNetwork, isBuyTrade, isExchangeTrade } from '../utils';

const CSV_BOM = '\uFEFF';

export const TRADING_HISTORY_CSV_COLUMNS = [
    'orderId',
    'date',
    'type',
    'spentAmount',
    'spendTicker',
    'spendNetwork',
    'spendTransactionId',
    'receiveAmount',
    'receiveTicker',
    'receiveNetwork',
    'provider',
    'status',
    'receiveTransactionId',
    'paymentId',
] as const;

export type TradingHistoryCsvColumn = (typeof TRADING_HISTORY_CSV_COLUMNS)[number];
export type TradingHistoryCsvColumnLabels = Record<TradingHistoryCsvColumn, string>;
export type TradingHistoryCsvRow = Record<TradingHistoryCsvColumn, string>;

type TradingHistoryCsvResolvers = {
    getCoinSymbol: (cryptoId: CryptoId) => string | undefined;
    getProviderName: (name: string | undefined, tradeType: TradingType) => string | undefined;
};

export const getTradingHistoryCsvType = (tradeType: TradingType): string =>
    tradeType === 'exchange' ? 'swap' : tradeType;

export const getTradingHistoryCsvRow = (
    trade: TradingTransaction,
    { getCoinSymbol, getProviderName }: TradingHistoryCsvResolvers,
): TradingHistoryCsvRow => {
    const { tradeType, data } = trade;
    const { fromValue, fromCurrency, toValue, toCurrency, isFromCrypto, isToCrypto } =
        getTradeOperationData(data);

    const resolveTicker = (
        currency: string | CryptoId | undefined,
        isCrypto: boolean | undefined,
    ) => {
        if (!currency) {
            return '';
        }

        return isCrypto ? (getCoinSymbol(currency as CryptoId) ?? currency) : currency;
    };

    const resolveNetwork = (
        currency: string | CryptoId | undefined,
        isCrypto: boolean | undefined,
    ) => (isCrypto && currency ? (cryptoIdToNetwork(currency as CryptoId)?.name ?? '') : '');

    const getSpendTransactionId = () => {
        if (trade.tradeType === 'sell') {
            return trade.data.txid;
        }

        if (trade.tradeType === 'exchange') {
            return trade.data.isDex ? trade.data.receiveTxHash : trade.sendTxid;
        }

        return undefined;
    };
    const receiveTransactionId =
        isBuyTrade(data) || isExchangeTrade(data) ? (data.receiveTxHash ?? '') : '';

    return {
        orderId: data.orderId ?? '',
        date: trade.date ?? '',
        type: getTradingHistoryCsvType(tradeType),
        spentAmount: fromValue ?? '',
        spendTicker: resolveTicker(fromCurrency, isFromCrypto),
        spendNetwork: resolveNetwork(fromCurrency, isFromCrypto),
        spendTransactionId: getSpendTransactionId() ?? '',
        receiveAmount: toValue ?? '',
        receiveTicker: resolveTicker(toCurrency, isToCrypto),
        receiveNetwork: resolveNetwork(toCurrency, isToCrypto),
        provider: getProviderName(data.exchange, tradeType) ?? '',
        status: data.status ?? '',
        receiveTransactionId,
        paymentId: 'paymentId' in data ? (data.paymentId ?? '') : '',
    };
};

export const buildTradingHistoryCsv =
    (labels: TradingHistoryCsvColumnLabels) =>
    (trades: TradingTransaction[], resolvers: TradingHistoryCsvResolvers): string => {
        const header = TRADING_HISTORY_CSV_COLUMNS.map(column =>
            sanitizeCsvValue(labels[column]),
        ).join(CSV_SEPARATOR);

        const rows = trades.map(trade => {
            const row = getTradingHistoryCsvRow(trade, resolvers);

            return TRADING_HISTORY_CSV_COLUMNS.map(column => sanitizeCsvValue(row[column])).join(
                CSV_SEPARATOR,
            );
        });

        return CSV_BOM + [header, ...rows].join(CSV_NEWLINE);
    };

/**
 * The catalogs that live in their own query, which the export loads before it runs.
 */
export type TradingHistoryCsvQueryCatalogs = {
    buy: TradingBuyCatalog | undefined;
    sell: TradingSellCatalog | undefined;
};

export const prepareTradingHistoryCsv =
    (labels: TradingHistoryCsvColumnLabels) =>
    (
        state: TradingRootState,
        trades: TradingTransaction[],
        queryCatalogs: TradingHistoryCsvQueryCatalogs,
    ): string =>
        buildTradingHistoryCsv(labels)(trades, {
            getCoinSymbol: cryptoId => selectTradingCoinSymbolByCryptoId(state, cryptoId),
            getProviderName: (name, tradeType) =>
                tradeType === 'exchange'
                    ? selectTradingProviderCompanyName(state, name, tradeType)
                    : ((name && queryCatalogs[tradeType]?.providerInfos[name]?.companyName) ??
                      name),
        });
