import { type ExchangeBridgeSpeed, type ExchangeTrade } from 'invity-api';

import { createThunk } from '@trezor/redux-utils';

import { fetchSelectedProviderQuoteThunk } from './fetchSelectedProviderQuoteThunk';
import { TRADING_EXCHANGE_THUNK_PREFIX } from '../../constants';
import { tradingExchangeActions } from '../../reducers/exchangeReducer';
import { type TradingRootState } from '../../reducers/tradingCommonReducer';
import {
    selectTradingExchangeQuotesRequest,
    selectTradingExchangeSelectedQuoteSwapSlippage,
} from '../../selectors/tradingSelectors';
import { type TradingError } from '../../types';

const setBridgeSpeedRejectedValue: TradingError = {
    type: 'error',
    code: 'refresh-transaction-failed',
};

export type SetBridgeSpeedThunkProps = {
    bridgeSpeed: ExchangeBridgeSpeed;
};

export type SetBridgeSpeedThunkState = TradingRootState;

export const setBridgeSpeedThunk = createThunk<
    ExchangeTrade,
    SetBridgeSpeedThunkProps,
    { rejectValue: TradingError; state: SetBridgeSpeedThunkState }
>(
    `${TRADING_EXCHANGE_THUNK_PREFIX}/setBridgeSpeed`,
    async ({ bridgeSpeed }, { dispatch, getState, rejectWithValue, fulfillWithValue }) => {
        const quotesRequest = selectTradingExchangeQuotesRequest(getState());
        const swapSlippage = selectTradingExchangeSelectedQuoteSwapSlippage(getState());

        if (!quotesRequest) {
            return rejectWithValue(setBridgeSpeedRejectedValue);
        }

        dispatch(tradingExchangeActions.saveQuoteRequest({ ...quotesRequest, bridgeSpeed }));

        // the exchange form below the preview would prefetch the approval of a re-selected quote
        const result = await dispatch(fetchSelectedProviderQuoteThunk({ shouldSaveQuotes: false }));

        if (!fetchSelectedProviderQuoteThunk.fulfilled.match(result)) {
            dispatch(tradingExchangeActions.saveQuoteRequest(quotesRequest));

            return rejectWithValue(setBridgeSpeedRejectedValue);
        }

        const freshQuote = {
            ...result.payload,
            swapSlippage: swapSlippage ?? result.payload.swapSlippage,
        };

        dispatch(tradingExchangeActions.saveSelectedQuote(freshQuote));

        return fulfillWithValue(freshQuote);
    },
);
