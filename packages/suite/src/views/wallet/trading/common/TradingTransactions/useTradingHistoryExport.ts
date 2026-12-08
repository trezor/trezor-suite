import { useStore } from 'react-redux';

import { type TranslationFunction, useTranslation } from '@suite/intl';
import { useMutation, useQueryClient } from '@suite-common/react-query';
import { triggerWebDownloadFile } from '@suite-common/suite-utils';
import { notificationsActions } from '@suite-common/toast-notifications';
import {
    TRADING_SECTION_CATALOGS,
    type TradingHistoryCsvColumnLabels,
    type TradingRootStateWithDeviceAndAccounts,
    type TradingType,
    getTradingBuyCatalogQueryOptions,
    getTradingExchangeCatalogQueryOptions,
    getTradingSellCatalogQueryOptions,
    isTradingStoreCatalog,
    prepareTradingHistoryCsv,
    selectDeviceTradingTradesOrderedByDate,
    tradingThunks,
} from '@suite-common/trading';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { unique } from '@trezor/utils';

import { getExportedFileName } from '#src/utils/wallet/exportTransactionsUtils';

const CSV_MIME_TYPE = 'text/csv;charset=utf-8';
const CSV_FILE_NAME = 'trade_history';

const getCsvColumnLabels = (
    translationString: TranslationFunction,
): TradingHistoryCsvColumnLabels => ({
    orderId: translationString('TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_ORDER_ID'),
    date: translationString('TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_DATE'),
    type: translationString('TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_TYPE'),
    spentAmount: translationString('TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_SPENT_AMOUNT'),
    spendTicker: translationString('TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_SPEND_TICKER'),
    spendNetwork: translationString('TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_SPEND_NETWORK'),
    spendTransactionId: translationString(
        'TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_SPEND_TRANSACTION_ID',
    ),
    receiveAmount: translationString('TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_RECEIVE_AMOUNT'),
    receiveTicker: translationString('TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_RECEIVE_TICKER'),
    receiveNetwork: translationString('TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_RECEIVE_NETWORK'),
    provider: translationString('TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_PROVIDER'),
    status: translationString('TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_STATUS'),
    receiveTransactionId: translationString(
        'TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_RECEIVE_TRANSACTION_ID',
    ),
    paymentId: translationString('TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_PAYMENT_ID'),
});

export const useTradingHistoryExport = () => {
    const store = useStore<TradingRootStateWithDeviceAndAccounts>();
    const { dispatch } = useServices(injectDispatch);
    const { translationString } = useTranslation();
    const queryClient = useQueryClient();

    const exportTradeHistory = async () => {
        const trades = selectDeviceTradingTradesOrderedByDate(store.getState());
        const hasTradesOfType = (tradeType: TradingType) =>
            trades.some(trade => trade.tradeType === tradeType);
        const [buyCatalog, sellCatalog, exchangeCatalog] = await Promise.all([
            hasTradesOfType('buy')
                ? queryClient.query(getTradingBuyCatalogQueryOptions()).catch(() => undefined)
                : undefined,
            hasTradesOfType('sell')
                ? queryClient.query(getTradingSellCatalogQueryOptions()).catch(() => undefined)
                : undefined,
            hasTradesOfType('exchange')
                ? queryClient.query(getTradingExchangeCatalogQueryOptions()).catch(() => undefined)
                : undefined,
            dispatch(
                tradingThunks.loadTradingCatalogsThunk({
                    catalogs: unique(
                        trades.flatMap(trade => TRADING_SECTION_CATALOGS[trade.tradeType]),
                    ).filter(isTradingStoreCatalog),
                }),
            ),
        ]);

        const csvContent = prepareTradingHistoryCsv(getCsvColumnLabels(translationString))(
            store.getState(),
            trades,
            { buy: buyCatalog, sell: sellCatalog, exchange: exchangeCatalog },
        );

        triggerWebDownloadFile(
            new Blob([csvContent], { type: CSV_MIME_TYPE }),
            getExportedFileName(CSV_FILE_NAME, 'csv'),
        );
    };

    const showExportFailedToast = () =>
        dispatch(
            notificationsActions.addToast({
                type: 'error',
                error: translationString('TR_EXPORT_FAIL'),
            }),
        );

    return useMutation({
        mutationFn: exportTradeHistory,
        onError: showExportFailedToast,
        retry: false,
    });
};
