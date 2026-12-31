import { type CryptoId, type ExchangeTrade } from 'invity-api';

import { type QueryClientDep } from '@suite-common/react-query';
import { type Account } from '@suite-common/wallet-types';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import {
    type ValidateExchangeReceiveAddressThunkDeps,
    validateExchangeReceiveAddressThunk,
} from './validateExchangeReceiveAddressThunk';
import { TRADING_EXCHANGE_THUNK_PREFIX } from '../../constants';
import { getCachedTradingCoinSymbol } from '../../queries/catalogs/useTradingInfoCatalogQuery';
import { tradingExchangeActions } from '../../reducers/exchangeReducer';
import { type TradingRootState, tradingActions } from '../../reducers/tradingCommonReducer';
import {
    selectTradingExchangeAccountKey,
    selectTradingExchangeQuotesRequest,
    selectTradingExchangeReceiveAccountKey,
    selectTradingExchangeSelectedQuote,
} from '../../selectors/tradingSelectors';
import { tradeApi } from '../../tradeApi';
import { type TradingError } from '../../types';
import { getUnusedAddressFromAccount } from '../../utils';
import { resolveExchangeTradeError } from '../../utils/exchange/resolveExchangeTradeError';
import { getInvityErrorCause } from '../../utils/tradingErrorUtils';
import { logErrorThunk } from '../common/logErrorThunk';

export type ConfirmExchangeTradeThunkProps = {
    returnUrl: string;
    receiveAddress: string;
    account: Account;
    trade?: ExchangeTrade;
    approvalFlow?: boolean;
    isTradeSubmitted?: boolean;
    isRetryCurrent?: () => boolean;

    triggerAnalyticsTradeConfirmation: () => void;
    processResponseData: (response: ExchangeTrade) => void;
    nextStep?: () => void;
};

export type ConfirmExchangeTradeThunkState = TradingRootState;

export type ConfirmExchangeTradeThunkDeps = ValidateExchangeReceiveAddressThunkDeps &
    WithServices<QueryClientDep>;

export const confirmExchangeTradeThunk = createThunk<
    ExchangeTrade | undefined,
    ConfirmExchangeTradeThunkProps,
    {
        rejectValue: TradingError;
        state: ConfirmExchangeTradeThunkState;
        extra: ConfirmExchangeTradeThunkDeps;
    }
>(
    `${TRADING_EXCHANGE_THUNK_PREFIX}/confirmTrade`,
    async (
        {
            trade,
            returnUrl,
            receiveAddress,
            account,
            approvalFlow = false,
            isTradeSubmitted = false,
            isRetryCurrent,
            triggerAnalyticsTradeConfirmation,
            processResponseData,
            nextStep,
        },
        { dispatch, getState, signal, rejectWithValue, extra },
    ) => {
        const getCoinSymbol = (cryptoId: CryptoId) =>
            getCachedTradingCoinSymbol(extra.services.queryClient, cryptoId);

        triggerAnalyticsTradeConfirmation();

        const selectedQuote = selectTradingExchangeSelectedQuote(getState());
        const selectedQuoteRequestData = selectTradingExchangeQuotesRequest(getState());
        const sendAccountKey = selectTradingExchangeAccountKey(getState());
        const receiveAccountKey = selectTradingExchangeReceiveAccountKey(getState());
        const { address: refundAddress } = getUnusedAddressFromAccount(account);

        if (!trade) {
            trade = selectedQuote;
        }

        if (!trade || !refundAddress || !trade.quoteId) {
            return undefined;
        }

        const isReceiveAddressAccepted =
            isTradeSubmitted ||
            (await dispatch(
                validateExchangeReceiveAddressThunk({
                    receiveAddress,
                    receiveCryptoId: trade.receive,
                }),
            ).unwrap());

        if (!isReceiveAddressAccepted || isRetryCurrent?.() === false) {
            return undefined;
        }

        if (trade.isDex) {
            trade = { ...trade, receiveAddress };

            if (!trade.fromAddress) {
                trade = {
                    ...trade,
                    fromAddress: selectedQuoteRequestData?.fromAddress ?? refundAddress,
                };
            }
        }

        const confirmRequestTimestamp = Date.now();
        const apiKey = tradeApi.getCurrentApiKey();
        const rawResponse = await tradeApi.doExchangeTrade(
            {
                trade,
                receiveAddress,
                refundAddress,
                returnUrl,
                approvalFlow,
            },
            signal,
        );

        if (signal.aborted || isRetryCurrent?.() === false) {
            return undefined;
        }

        // invity drops DEX-specific fields on the response — preserve those the review flow needs
        const response = rawResponse && {
            ...rawResponse,
            isDex: rawResponse.isDex ?? trade.isDex,
            receiveTxHash: rawResponse.receiveTxHash ?? trade.receiveTxHash,
            swapSlippage: rawResponse.swapSlippage || trade.swapSlippage,
            receiveAddress: rawResponse.receiveAddress ?? trade.receiveAddress,
        };

        if (!response) {
            dispatch(
                logErrorThunk({
                    errorMessage: 'No response from the server',
                    tradingType: 'exchange',
                    shouldSetLastErrorMessage: false,
                }),
            );

            return rejectWithValue({ type: 'error', code: 'no-response' });
        }

        if (
            response.error ||
            !response.status ||
            !response.orderId ||
            response.status === 'ERROR'
        ) {
            if (!response.orderId) {
                const tradeError = resolveExchangeTradeError(response, { getCoinSymbol });
                const cause = tradeError.message
                    ? getInvityErrorCause(tradeError.message)
                    : undefined;

                dispatch(
                    logErrorThunk({
                        errorMessage: tradeError,
                        tradingType: 'exchange',
                        shouldSetLastErrorMessage: false,
                    }),
                );

                return rejectWithValue({ type: 'error', code: 'invalid-response', cause });
            }

            dispatch(tradingExchangeActions.saveSelectedQuote(response));

            const shouldRouteFailedTradeToDetail = isTradeSubmitted && response.status === 'ERROR';

            if (shouldRouteFailedTradeToDetail) {
                dispatch(
                    tradingActions.saveTrade({
                        tradeType: 'exchange',
                        date: new Date().toISOString(),
                        key: response.orderId,
                        data: response,
                        sendAccountKey,
                        receiveAccountKey,
                        apiKey,
                    }),
                );
                dispatch(tradingExchangeActions.saveTransactionId(response.orderId));
                nextStep?.();

                return undefined;
            }

            dispatch(
                logErrorThunk({
                    errorMessage: resolveExchangeTradeError(response, { getCoinSymbol }),
                    tradingType: 'exchange',
                }),
            );

            return undefined;
        }

        const isResponseAddressAccepted =
            isTradeSubmitted ||
            (await dispatch(
                validateExchangeReceiveAddressThunk({
                    receiveAddress: response.receiveAddress ?? receiveAddress,
                    receiveCryptoId: response.receive ?? trade.receive,
                }),
            ).unwrap());

        if (!isResponseAddressAccepted || isRetryCurrent?.() === false) {
            return undefined;
        }

        if (response.status === 'APPROVAL_REQ' || response.status === 'APPROVAL_PENDING') {
            dispatch(tradingExchangeActions.saveSelectedQuote(response));

            return response;
        }

        if (response.status === 'SIGN_DATA') {
            dispatch(tradingExchangeActions.saveSelectedQuote(response));
            dispatch(tradingExchangeActions.setFormStep('SIGN_DATA'));

            return response;
        }

        if (response.status === 'CONFIRM') {
            dispatch(tradingExchangeActions.saveSelectedQuote(response));
            dispatch(tradingExchangeActions.setSelectedQuoteTimestamp(confirmRequestTimestamp));
            dispatch(tradingExchangeActions.setFormStep('SEND_TRANSACTION'));

            return response;
        }

        // CONFIRMING, SUCCESS, LOADING
        dispatch(tradingExchangeActions.saveSelectedQuote(response));
        dispatch(
            tradingActions.saveTrade({
                tradeType: 'exchange',
                date: new Date().toISOString(),
                key: response.orderId,
                data: response,
                sendAccountKey,
                receiveAccountKey,
                apiKey,
            }),
        );
        dispatch(tradingExchangeActions.saveTransactionId(response.orderId));

        if (response.tradeForm?.form) {
            processResponseData(response);

            return response;
        }
        if (response.status === 'LOADING') {
            dispatch(tradingExchangeActions.setFormStep('SEND_TRANSACTION'));

            return response;
        }

        nextStep?.();

        return response;
    },
);
