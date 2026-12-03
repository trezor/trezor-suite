import { type ExchangeTrade } from 'invity-api';

import { createThunk } from '@trezor/redux-utils';

import { fetchSelectedProviderQuoteThunk } from './fetchSelectedProviderQuoteThunk';
import { TRADING_EXCHANGE_THUNK_PREFIX } from '../../constants';
import { tradingExchangeActions } from '../../reducers/exchangeReducer';
import { type TradingRootState } from '../../reducers/tradingCommonReducer';
import { selectTradingExchangeQuotesRequest } from '../../selectors/tradingSelectors';
import { type TradingBridgeSpeed, type TradingError } from '../../types';
import { withQuotesRequestBridgeSpeed } from '../../utils/exchange/bridgeSpeedUtils';

const setBridgeSpeedRejectedValue: TradingError = {
    type: 'error',
    code: 'refresh-transaction-failed',
};

export type SetBridgeSpeedThunkProps = {
    bridgeSpeed: TradingBridgeSpeed;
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

        if (!quotesRequest) {
            return rejectWithValue(setBridgeSpeedRejectedValue);
        }

        dispatch(
            tradingExchangeActions.saveQuoteRequest(
                withQuotesRequestBridgeSpeed({ request: quotesRequest, bridgeSpeed }),
            ),
        );

        const result = await dispatch(fetchSelectedProviderQuoteThunk());

        if (!fetchSelectedProviderQuoteThunk.fulfilled.match(result)) {
            dispatch(tradingExchangeActions.saveQuoteRequest(quotesRequest));

            return rejectWithValue(setBridgeSpeedRejectedValue);
        }

        dispatch(tradingExchangeActions.saveSelectedQuote(result.payload));

        return fulfillWithValue(result.payload);
    },
);
