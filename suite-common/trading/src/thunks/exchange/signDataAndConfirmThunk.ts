import { type ExchangeTrade } from 'invity-api';

import { type TrezorDevice } from '@suite-common/suite-types';
import { type Account } from '@suite-common/wallet-types';
import TrezorConnect, {
    type EthereumSignTypedDataMessage,
    type EthereumSignTypedDataTypes,
} from '@trezor/connect';
import { createThunk } from '@trezor/redux-utils';

import {
    type ConfirmExchangeTradeThunkDeps,
    type ConfirmExchangeTradeThunkState,
    confirmExchangeTradeThunk,
} from './confirmExchangeTradeThunk';
import { TRADING_EXCHANGE_THUNK_PREFIX } from '../../constants';
import { type TradingRootState, tradingActions } from '../../reducers/tradingCommonReducer';
import {
    selectTradingExchangeAccountKey,
    selectTradingExchangeReceiveAccountKey,
    selectTradingExchangeSelectedQuote,
} from '../../selectors/tradingSelectors';
import { tradeApi } from '../../tradeApi';
import { type TradingError } from '../../types';
import { getConnectErrorCause } from '../../utils/tradingErrorUtils';
import { isSigningCancelErrorCode } from '../../utils/typeGuards';
import { logErrorThunk } from '../common/logErrorThunk';

export type SignDataAndConfirmThunkProps = {
    account: Account;
    device: TrezorDevice | undefined;

    returnUrl: string;
    triggerAnalyticsTradeConfirmation: () => void;
    processResponseData: (response: ExchangeTrade) => void;
    nextStep: () => void;
};

const signDataRejectedValue: TradingError = {
    type: 'sign-tx-error',
    code: 'cannot-send-transaction',
};

export type SignDataAndConfirmThunkState = TradingRootState & ConfirmExchangeTradeThunkState;

export type SignDataAndConfirmThunkDeps = ConfirmExchangeTradeThunkDeps;

export const signDataAndConfirmThunk = createThunk<
    undefined,
    SignDataAndConfirmThunkProps,
    {
        rejectValue: TradingError;
        state: SignDataAndConfirmThunkState;
        extra: SignDataAndConfirmThunkDeps;
    }
>(
    `${TRADING_EXCHANGE_THUNK_PREFIX}/signDataAndConfirm`,
    async (
        {
            account,
            device,
            returnUrl,
            triggerAnalyticsTradeConfirmation,
            processResponseData,
            nextStep,
        },
        { dispatch, getState, rejectWithValue },
    ) => {
        const selectedQuote = selectTradingExchangeSelectedQuote(getState());
        const sendAccountKey = selectTradingExchangeAccountKey(getState());
        const receiveAccountKey = selectTradingExchangeReceiveAccountKey(getState());
        const apiKey = tradeApi.getCurrentApiKey();

        if (!selectedQuote?.signData) {
            dispatch(
                logErrorThunk({
                    errorMessage: 'Cannot sign, missing data',
                    tradingType: 'exchange',
                }),
            );

            return rejectWithValue(signDataRejectedValue);
        }

        if (
            account.networkType !== 'ethereum' ||
            selectedQuote.signData.type !== 'eip712-typed-data'
        ) {
            dispatch(
                logErrorThunk({
                    errorMessage: 'Cannot sign data, unsupported network',
                    tradingType: 'exchange',
                }),
            );

            return rejectWithValue(signDataRejectedValue);
        }

        const typedData = selectedQuote?.signData
            .data as EthereumSignTypedDataMessage<EthereumSignTypedDataTypes>;

        dispatch(tradingActions.setModalAccountKey(account.key));
        const result = await TrezorConnect.ethereumSignTypedData({
            path: account.path,
            metamask_v4_compat: true,
            data: typedData,
            device: {
                path: device?.path,
                instance: device?.instance,
                state: device?.state,
                useEmptyPassphrase: device?.useEmptyPassphrase,
            },
        });

        if (!result.success) {
            if (isSigningCancelErrorCode(result.error.code)) {
                return rejectWithValue({
                    ...signDataRejectedValue,
                    type: 'sign-cancelled',
                    cause: getConnectErrorCause(result.error),
                });
            }

            dispatch(
                logErrorThunk({
                    errorMessage: result.error.message,
                    tradingType: 'exchange',
                    toastType: 'sign-message-error',
                }),
            );

            return rejectWithValue({
                ...signDataRejectedValue,
                cause: getConnectErrorCause(result.error),
            });
        }

        const trade = {
            ...selectedQuote,
            signature: result.payload.signature,
            status: 'SIGN_DATA' as const,
        };

        if (!trade.receiveAddress) {
            return rejectWithValue(signDataRejectedValue);
        }

        dispatch(
            tradingActions.saveTrade({
                tradeType: 'exchange',
                date: new Date().toISOString(),
                key: trade.orderId,
                data: trade,
                sendAccountKey,
                receiveAccountKey,
                apiKey,
            }),
        );

        await dispatch(
            confirmExchangeTradeThunk({
                trade,
                returnUrl,
                receiveAddress: trade.receiveAddress,
                account,
                isTradeSubmitted: true,
                triggerAnalyticsTradeConfirmation,
                processResponseData,
                nextStep,
            }),
        ).unwrap();
    },
);
