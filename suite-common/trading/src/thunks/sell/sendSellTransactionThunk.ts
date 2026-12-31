import { isRejected } from '@reduxjs/toolkit';
import { type SellFiatTrade } from 'invity-api';

import { type QueryClientDep } from '@suite-common/react-query';
import { type Account } from '@suite-common/wallet-types';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import { TRADING_SELL_THUNK_PREFIX } from '../../constants';
import { getCachedTradingSellCatalog } from '../../queries/catalogs/useTradingSellCatalogQuery';
import { tradingSellActions } from '../../reducers/sellReducer';
import { type TradingRootState, tradingActions } from '../../reducers/tradingCommonReducer';
import {
    selectTradingSellSelectedQuote,
    selectTradingSellTradeByOrderId,
    selectTradingTradeApiKey,
} from '../../selectors/tradingSelectors';
import { tradeApi } from '../../tradeApi';
import { type TradingError } from '../../types';
import { getTradingFormState } from '../../utils';
import { sellUtils } from '../../utils/sell/sellUtils';
import { toSendTransactionTradingError } from '../../utils/tradingErrorUtils';
import { tradingThunks } from '../common';
import { buildRecomposeInputsFromTrade } from '../common/buildRecomposeInputsFromTrade';
import {
    type RecomposeAndSignTxThunkDeps,
    type RecomposeAndSignTxThunkProps,
    type RecomposeAndSignTxThunkState,
} from '../common/recomposeAndSignTxThunk';

export type SendSellTransactionThunkProps = {
    account: Account;
    trade: SellFiatTrade | undefined;
    shouldSendInSats: boolean | undefined;
    decimals: number;
    isSlip24Active?: boolean;

    nextStep: () => void;
    signAndPushSendFormTransaction: RecomposeAndSignTxThunkProps['signAndPushSendFormTransaction'];
};

export type SendSellTransactionThunkState = TradingRootState & RecomposeAndSignTxThunkState;

export type SendSellTransactionThunkDeps = WithServices<QueryClientDep> &
    RecomposeAndSignTxThunkDeps;

export const sendSellTransactionThunk = createThunk<
    undefined,
    SendSellTransactionThunkProps,
    {
        rejectValue: TradingError;
        state: SendSellTransactionThunkState;
        extra: SendSellTransactionThunkDeps;
    }
>(
    `${TRADING_SELL_THUNK_PREFIX}/sendTransaction`,
    async (
        {
            account,
            trade,
            shouldSendInSats,
            decimals,
            isSlip24Active,
            nextStep,
            signAndPushSendFormTransaction,
        },
        { dispatch, getState, rejectWithValue, extra },
    ) => {
        const selectedQuote = selectTradingSellSelectedQuote(getState());
        const providers = getCachedTradingSellCatalog(extra.services.queryClient)?.providerInfos;
        const selectedTrade = trade ?? selectedQuote;
        // destinationAddress may be set by useTradingWatchTrade hook to the trade object
        const destinationAddress = selectedTrade?.destinationAddress ?? trade?.destinationAddress;

        const getSavedTrade = () =>
            selectTradingSellTradeByOrderId(getState(), selectedTrade?.orderId);

        const savedTrade = getSavedTrade();

        dispatch(tradingActions.setModalAccountKey(account.key));

        if (savedTrade?.data.txid) {
            dispatch(tradingSellActions.saveTransactionId(savedTrade.key));
            nextStep();

            return;
        }

        if (!selectedTrade?.orderId || !destinationAddress || !selectedTrade.cryptoStringAmount) {
            return rejectWithValue({
                type: 'error',
                code: 'cannot-send-transaction',
            });
        }
        const tradingFormState = getTradingFormState({
            activeSection: 'sell',
            providers,
            trade: selectedTrade,
            isSlip24Active,
            sendAccountKey: account.key,
        });
        const { destinationPaymentExtraId } = selectedTrade;
        const recomposeInputs = buildRecomposeInputsFromTrade({
            destinationAddress,
            cryptoStringAmount: selectedTrade.cryptoStringAmount,
            destinationPaymentExtraId,
            shouldSendInSats,
            decimals,
        });

        const recomposeAndSignTx = await dispatch(
            tradingThunks.recomposeAndSignTxThunk({
                account,
                ...recomposeInputs,
                isSlip24Active,
                signAndPushSendFormTransaction,
                tradingFormState,
            }),
        );

        if (isRejected(recomposeAndSignTx)) {
            return rejectWithValue(
                toSendTransactionTradingError(
                    recomposeAndSignTx.payload ?? recomposeAndSignTx.error,
                ),
            );
        }

        const { txid } = recomposeAndSignTx.payload.payload;
        const { orderId, cryptoStringAmount } = selectedTrade;
        // The saved trade could have been updated while the transaction was being sent.
        const sentData: SellFiatTrade = {
            ...selectedTrade,
            ...getSavedTrade()?.data,
            txid,
            cryptoStringAmount,
            destinationAddress,
            destinationPaymentExtraId,
        };
        const apiKey = selectTradingTradeApiKey(getState(), orderId) ?? tradeApi.getCurrentApiKey();

        // The transaction can't be taken back, so saving the trade must not wait for the confirmation.
        dispatch(
            tradingActions.saveTrade({
                tradeType: 'sell',
                date: new Date().toISOString(),
                key: orderId,
                data: sentData,
                sendAccountKey: account.key,
                apiKey,
            }),
        );
        dispatch(tradingSellActions.saveTransactionId(orderId));
        nextStep();

        const response = await tradeApi.doSellConfirm(sentData, apiKey);
        const currentTrade = getSavedTrade();

        if (currentTrade && !response?.error && response?.orderId === orderId) {
            const data = sellUtils.mergeTradeUpdate({
                requestedData: sentData,
                currentData: currentTrade.data,
                updates: { ...response, error: undefined },
            });

            if (data !== currentTrade.data) {
                dispatch(tradingActions.saveTrade({ ...currentTrade, data }));
            }
        }
    },
);
