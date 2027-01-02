import { type Account } from '@suite-common/wallet-types';
import { createThunk } from '@trezor/redux-utils';
import { exhaustive } from '@trezor/type-utils';
import { typedObjectKeys } from '@trezor/utils';

import { resolveTradeApiKey } from './setTradeApiKeyThunk';
import { TRADING_THUNK_PREFIX } from '../../constants';
import { tradingBuyActions } from '../../reducers/buyReducer';
import { tradingExchangeActions } from '../../reducers/exchangeReducer';
import { tradingSellActions } from '../../reducers/sellReducer';
import { type TradingRootState, tradingActions } from '../../reducers/tradingCommonReducer';
import {
    selectTradingBuySelectedQuote,
    selectTradingExchangeSelectedQuote,
    selectTradingSellSelectedQuote,
    selectTradingSellTradeByOrderId,
} from '../../selectors/tradingSelectors';
import { tradeApi } from '../../tradeApi';
import {
    type TradingTradeMapProps,
    type TradingTransaction,
    type TradingType,
    type TradingWatchTradeResponsePropsMap,
} from '../../types';
import { sellUtils } from '../../utils/sell/sellUtils';

export type WatchTradeThunk = {
    account: Account;
    trade: TradingTransaction;
    refreshCount: number;
};

type WatchTradeDataProps = {
    trade: TradingTransaction;
    refreshCount: number;
    apiKey: string;
};

type WatchTradeDataResultProps<T extends TradingType> = {
    tradeData: TradingTradeMapProps[T];
    response: TradingWatchTradeResponsePropsMap[T];
};

const getDefinedWatchUpdates = <T extends TradingType>(
    response: TradingWatchTradeResponsePropsMap[T],
): Partial<TradingTradeMapProps[T]> =>
    Object.fromEntries(
        Object.entries(response).filter(([, value]) => value !== undefined),
    ) as Partial<TradingTradeMapProps[T]>;

const watchTradeData = async <T extends TradingType>({
    trade,
    refreshCount,
    apiKey,
}: WatchTradeDataProps): Promise<WatchTradeDataResultProps<T> | undefined> => {
    const response = await tradeApi.watchTrade<T>(
        trade.data,
        trade.tradeType,
        refreshCount,
        apiKey,
    );

    if (!response) {
        return;
    }

    const updates = {
        ...getDefinedWatchUpdates(response),
        // always apply, even if undefined
        error: response.error,
    };
    const updateKeys = typedObjectKeys(updates);

    const hasChanges = updateKeys.some(
        key => trade.data[key as keyof typeof trade.data] !== updates[key],
    );

    if (!hasChanges) {
        return;
    }

    const tradeData = {
        ...trade.data,
        ...updates,
    } as TradingTradeMapProps[T];

    return {
        tradeData,
        response,
    };
};

export type WatchTradeThunkState = TradingRootState;

export const watchTradeThunk = createThunk<void, WatchTradeThunk, { state: WatchTradeThunkState }>(
    `${TRADING_THUNK_PREFIX}/watchTrade`,
    async ({ account, trade, refreshCount }, { dispatch, getState }) => {
        const apiKey = trade.apiKey ?? resolveTradeApiKey(account, dispatch, getState);

        const { tradeType } = trade;

        switch (tradeType) {
            case 'buy': {
                const data = await watchTradeData<typeof tradeType>({
                    trade,
                    refreshCount,
                    apiKey,
                });

                if (!data) {
                    return;
                }

                const selectedQuote = selectTradingBuySelectedQuote(getState());

                if (selectedQuote?.paymentId === data.tradeData.paymentId) {
                    dispatch(tradingBuyActions.saveSelectedQuote(data.tradeData));
                }

                dispatch(
                    tradingActions.saveTrade({
                        tradeType,
                        date: trade.date,
                        key: data.tradeData.paymentId,
                        data: data.tradeData,
                        receiveAccountKey: trade.receiveAccountKey,
                        selectedAccountKey: account.key,
                    }),
                );

                return;
            }

            case 'sell': {
                const getCurrentTrade = () =>
                    selectTradingSellTradeByOrderId(getState(), trade.data.orderId) ?? trade;

                const requestedTrade = getCurrentTrade();
                const data = await watchTradeData<typeof tradeType>({
                    trade: requestedTrade,
                    refreshCount,
                    apiKey,
                });

                if (!data) {
                    return;
                }

                if (data.response.destinationAddress) {
                    // make sure destinationPaymentExtraId is not stale even when empty
                    data.tradeData.destinationPaymentExtraId =
                        data.response.destinationPaymentExtraId;
                }

                const currentTrade = getCurrentTrade();
                const tradeData = sellUtils.mergeTradeUpdate({
                    requestedData: requestedTrade.data,
                    currentData: currentTrade.data,
                    updates: data.tradeData,
                });

                // Saving an unchanged trade would start watching it again right away.
                if (tradeData === currentTrade.data) {
                    return;
                }

                const selectedQuote = selectTradingSellSelectedQuote(getState());

                if (selectedQuote?.orderId === tradeData.orderId) {
                    dispatch(tradingSellActions.saveSelectedQuote(tradeData));
                }

                dispatch(tradingActions.saveTrade({ ...currentTrade, data: tradeData }));

                return;
            }

            case 'exchange': {
                const data = await watchTradeData<typeof tradeType>({
                    trade,
                    refreshCount,
                    apiKey,
                });

                if (!data) {
                    return;
                }

                const selectedQuote = selectTradingExchangeSelectedQuote(getState());

                if (selectedQuote?.orderId === data.tradeData.orderId) {
                    dispatch(tradingExchangeActions.saveSelectedQuote(data.tradeData));
                }

                dispatch(
                    tradingActions.saveTrade({
                        tradeType,
                        date: trade.date,
                        key: data.tradeData.orderId,
                        data: data.tradeData,
                        sendAccountKey: trade.sendAccountKey,
                        receiveAccountKey: trade.receiveAccountKey,
                        sendTxid: trade.sendTxid,
                    }),
                );

                return;
            }

            /* istanbul ignore next */
            default:
                return exhaustive(tradeType);
        }
    },
);
