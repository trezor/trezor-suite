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
    selectTradingTradeApiKey,
    selectTradingTradeByOrderId,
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

        const savedTrade = selectTradingTradeByOrderId(getState(), selectedTrade?.orderId);
        const isAlreadySent = savedTrade?.tradeType === 'sell' && !!savedTrade.data.txid;

        dispatch(tradingActions.setModalAccountKey(account.key));

        if (isAlreadySent) {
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
        const tradeRequest: SellFiatTrade = {
            ...selectedTrade,
            txid,
            destinationAddress,
            destinationPaymentExtraId,
        };

        const { orderId } = selectedTrade;
        const apiKey = selectTradingTradeApiKey(getState(), orderId) ?? tradeApi.getCurrentApiKey();
        const saveSentTrade = (data: SellFiatTrade) =>
            dispatch(
                tradingActions.saveTrade({
                    tradeType: 'sell',
                    date: new Date().toISOString(),
                    key: orderId,
                    data,
                    sendAccountKey: account.key,
                    apiKey,
                }),
            );

        // The transaction can't be taken back, so saving the trade must not wait for the confirmation.
        saveSentTrade(tradeRequest);
        dispatch(tradingSellActions.saveTransactionId(orderId));
        nextStep();

        const response = await tradeApi.doSellConfirm(tradeRequest, apiKey);

        const sentTrade = selectTradingTradeByOrderId(getState(), orderId);

        if (sentTrade && !response?.error && response?.orderId === orderId) {
            saveSentTrade(
                sellUtils.keepNewerData({
                    requestedData: tradeRequest,
                    responseData: { ...tradeRequest, error: undefined, ...response },
                    savedTrade: sentTrade,
                }),
            );
        }
    },
);
