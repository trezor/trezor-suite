import { isRejected } from '@reduxjs/toolkit';
import { type ExchangeTrade } from 'invity-api';

import { type QueryClientDep } from '@suite-common/react-query';
import { type Account } from '@suite-common/wallet-types';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import { buildExchangeComposeInputs } from './buildExchangeComposeInputs';
import {
    type ConfirmExchangeTradeThunkDeps,
    type ConfirmExchangeTradeThunkState,
    confirmExchangeTradeThunk,
} from './confirmExchangeTradeThunk';
import { TRADING_EXCHANGE_THUNK_PREFIX } from '../../constants';
import { getCachedTradingExchangeProviders } from '../../queries/catalogs/useTradingExchangeCatalogQuery';
import { tradingExchangeActions } from '../../reducers/exchangeReducer';
import { type TradingRootState, tradingActions } from '../../reducers/tradingCommonReducer';
import {
    selectTradingExchangeAccountKey,
    selectTradingExchangeReceiveAccountKey,
    selectTradingExchangeSelectedQuote,
} from '../../selectors/tradingSelectors';
import { tradeApi } from '../../tradeApi';
import { type TradingError } from '../../types';
import { getTradingFormState } from '../../utils';
import { toSendTransactionTradingError } from '../../utils/tradingErrorUtils';
import { tradingThunks } from '../common';
import {
    type RecomposeAndSignTxThunkDeps,
    type RecomposeAndSignTxThunkProps,
    type RecomposeAndSignTxThunkState,
} from '../common/recomposeAndSignTxThunk';

export type SendDexTransactionThunkProps = {
    account: Account;
    returnUrl: string;
    decimals: number;
    shouldSendInSats: boolean | undefined;
    setMaxOutputId?: number | undefined;
    isSlip24Active?: boolean;

    nextStep: () => void;
    processResponseData: (response: ExchangeTrade) => void;
    triggerAnalyticsTradeConfirmation: () => void;
    signAndPushSendFormTransaction: RecomposeAndSignTxThunkProps['signAndPushSendFormTransaction'];
};

export type SendDexTransactionThunkState = TradingRootState &
    RecomposeAndSignTxThunkState &
    ConfirmExchangeTradeThunkState;

export type SendDexTransactionThunkDeps = ConfirmExchangeTradeThunkDeps &
    RecomposeAndSignTxThunkDeps &
    WithServices<QueryClientDep>;

export const sendDexTransactionThunk = createThunk<
    undefined,
    SendDexTransactionThunkProps,
    {
        rejectValue: TradingError;
        state: SendDexTransactionThunkState;
        extra: SendDexTransactionThunkDeps;
    }
>(
    `${TRADING_EXCHANGE_THUNK_PREFIX}/sendDexTransaction`,
    async (
        {
            account,
            returnUrl,
            decimals,
            shouldSendInSats,
            setMaxOutputId,
            nextStep,
            processResponseData,
            triggerAnalyticsTradeConfirmation,
            signAndPushSendFormTransaction,
        },
        { dispatch, getState, rejectWithValue, extra },
    ) => {
        const selectedQuote = selectTradingExchangeSelectedQuote(getState());
        const sendAccountKey = selectTradingExchangeAccountKey(getState());
        const receiveAccountKey = selectTradingExchangeReceiveAccountKey(getState());
        const providers = getCachedTradingExchangeProviders(extra.services.queryClient);
        const apiKey = tradeApi.getCurrentApiKey();
        const composeInputs =
            selectedQuote &&
            buildExchangeComposeInputs({
                selectedQuote,
                selectedTrade: selectedQuote,
                networkType: account.networkType,
                decimals,
                shouldSendInSats,
            });

        if (selectedQuote?.dexTx && !composeInputs) {
            return rejectWithValue({
                type: 'error',
                code: 'incorrect-serialized-data',
            });
        }

        if (
            !selectedQuote ||
            !composeInputs ||
            !selectedQuote.receiveAddress ||
            ((selectedQuote.status === 'APPROVAL_REQ' || selectedQuote.approvalType === 'ZERO') &&
                !selectedQuote.dexTx) ||
            (selectedQuote.status !== 'APPROVAL_REQ' && selectedQuote.status !== 'CONFIRM')
        ) {
            console.error('Failed to send dex transaction - invalid quote');

            return rejectWithValue({
                type: 'error',
                code: 'cannot-send-transaction',
            });
        }

        const tradingFormState = getTradingFormState({
            activeSection: 'exchange',
            providers,
            trade: selectedQuote,
            isSlip24Active: false,
            sendAccountKey: account.key,
            receiveAccountKey,
        });

        const recomposeAndSignTx = await dispatch(
            tradingThunks.recomposeAndSignTxThunk({
                account,
                ...composeInputs.recomposeInputs,
                setMaxOutputId,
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

        const { txid, isMevProtected } = recomposeAndSignTx.payload.payload;
        const trade = {
            ...selectedQuote,
            receiveAddress: selectedQuote.receiveAddress, // just for type assurance
        };

        const isSwapTx =
            selectedQuote.status === 'CONFIRM' && selectedQuote.approvalType !== 'ZERO';

        if (isSwapTx) {
            trade.receiveTxHash = txid;
            trade.status = 'CONFIRMING';

            dispatch(
                tradingActions.saveTrade({
                    tradeType: 'exchange',
                    date: new Date().toISOString(),
                    key: trade.orderId,
                    data: trade,
                    sendAccountKey,
                    receiveAccountKey,
                    apiKey,
                    isMevProtected,
                }),
            );
            dispatch(tradingExchangeActions.saveTransactionId(trade.orderId));

            nextStep();
        } else {
            trade.approvalSendTxHash = txid;
            trade.status = 'APPROVAL_PENDING';
        }

        await dispatch(
            confirmExchangeTradeThunk({
                trade,
                returnUrl,
                receiveAddress: trade.receiveAddress,
                account,
                isTradeSubmitted: true,
                triggerAnalyticsTradeConfirmation,
                processResponseData,
                nextStep: isSwapTx ? undefined : nextStep,
            }),
        );
    },
);
