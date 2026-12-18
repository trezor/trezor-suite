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
    selectTradingExchangeReceiveAccountKey,
    selectTradingExchangeSelectedQuote,
} from '../../selectors/tradingSelectors';
import { tradeApi } from '../../tradeApi';
import { getUnusedAddressFromAccount } from '../../utils';
import { resolveExchangeTradeError } from '../../utils/exchange/resolveExchangeTradeError';
import { logErrorThunk } from '../common/logErrorThunk';

export type ConfirmApprovalThunkProps = {
    receiveAddress: string;
    account: Account;
    trade?: ExchangeTrade;

    processResponseData: (response: ExchangeTrade) => void;
};

export type ConfirmApprovalThunkState = TradingRootState;

export type ConfirmApprovalThunkDeps = ValidateExchangeReceiveAddressThunkDeps &
    WithServices<QueryClientDep>;

export const confirmApprovalThunk = createThunk<
    ExchangeTrade | undefined,
    ConfirmApprovalThunkProps,
    { state: ConfirmApprovalThunkState; extra: ConfirmApprovalThunkDeps }
>(
    `${TRADING_EXCHANGE_THUNK_PREFIX}/confirmApproval`,
    async (
        { trade, receiveAddress, account, processResponseData },
        { dispatch, getState, extra },
    ) => {
        const getCoinSymbol = (cryptoId: CryptoId) =>
            getCachedTradingCoinSymbol(extra.services.queryClient, cryptoId);

        const selectedQuote = selectTradingExchangeSelectedQuote(getState());
        const sendAccountKey = selectTradingExchangeAccountKey(getState());
        const receiveAccountKey = selectTradingExchangeReceiveAccountKey(getState());
        const { address: refundAddress } = getUnusedAddressFromAccount(account);

        if (!trade) {
            trade = selectedQuote;
        }

        if (!refundAddress || !trade?.quoteId || !receiveAddress) {
            return undefined;
        }

        const isReceiveAddressAccepted = await dispatch(
            validateExchangeReceiveAddressThunk({ receiveAddress, receiveCryptoId: trade.receive }),
        ).unwrap();

        if (!isReceiveAddressAccepted) {
            return undefined;
        }

        trade = { ...trade, receiveAddress };

        if (!trade.fromAddress) {
            trade = { ...trade, fromAddress: refundAddress };
        }

        dispatch(tradingExchangeActions.saveTransactionId(undefined));

        const apiKey = tradeApi.getCurrentApiKey();
        const rawResponse = await tradeApi.doExchangeTrade({
            trade,
            receiveAddress,
            refundAddress,
            returnUrl: undefined,
        });

        // invity drops DEX-specific fields on the response — preserve those the review flow needs
        const response = rawResponse && {
            ...rawResponse,
            swapSlippage: rawResponse.swapSlippage || trade.swapSlippage,
        };

        if (!response) {
            dispatch(
                logErrorThunk({
                    errorMessage: 'No response from the server',
                    tradingType: 'exchange',
                }),
            );

            return undefined;
        }

        if (
            response.error ||
            !response.status ||
            !response.orderId ||
            response.status === 'ERROR'
        ) {
            dispatch(
                logErrorThunk({
                    errorMessage: resolveExchangeTradeError(response, { getCoinSymbol }),
                    tradingType: 'exchange',
                }),
            );
            dispatch(tradingExchangeActions.saveSelectedQuote(response));

            return response;
        }

        const isResponseAddressAccepted = await dispatch(
            validateExchangeReceiveAddressThunk({
                receiveAddress: response.receiveAddress ?? receiveAddress,
                receiveCryptoId: response.receive ?? trade.receive,
            }),
        ).unwrap();

        if (!isResponseAddressAccepted) {
            return undefined;
        }

        if (response.status === 'APPROVAL_REQ' || response.status === 'APPROVAL_PENDING') {
            // Preserve approval metadata — the API response may omit them.
            const normalizedResponse = {
                ...response,
                approvalType: response.approvalType ?? trade.approvalType,
                approvalSendTxHash: response.approvalSendTxHash ?? trade.approvalSendTxHash,
                preapprovedStringAmount:
                    response.preapprovedStringAmount ?? trade.preapprovedStringAmount,
            };

            dispatch(tradingExchangeActions.saveSelectedQuote(normalizedResponse));

            return normalizedResponse;
        }

        if (response.status === 'SIGN_DATA') {
            dispatch(tradingExchangeActions.saveSelectedQuote(response));
            dispatch(tradingExchangeActions.setFormStep('SIGN_DATA'));

            return response;
        }

        if (response.status === 'CONFIRM') {
            dispatch(tradingExchangeActions.saveSelectedQuote(response));
            dispatch(tradingExchangeActions.setFormStep('SEND_TRANSACTION'));

            return response;
        }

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
        }

        return response;
    },
);
