import { type UnknownAction } from '@reduxjs/toolkit';
import { type BuyTrade, type BuyTradeQuoteRequest, type FormResponse } from 'invity-api';

import { type QueryClientDep } from '@suite-common/react-query';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import { TRADING_BUY_THUNK_PREFIX } from '../../constants';
import { getCachedBuyProvider } from '../../queries/catalogs/useBuyCatalogQuery';
import { tradingBuyActions } from '../../reducers/buyReducer';
import { type TradingRootState, tradingActions } from '../../reducers/tradingCommonReducer';
import { selectTradingBuyQuotesRequest } from '../../selectors/tradingSelectors';
import { tradeApi } from '../../tradeApi';
import { logErrorThunk } from '../common/logErrorThunk';

export type SelectBuyQuoteThunkProps = {
    quote: BuyTrade;
    /** The request of the quote; defaults to the one saved in the trading state. */
    quotesRequest?: BuyTradeQuoteRequest;
    returnUrl: string;

    loginRequest: (form: FormResponse['form']) => void;
    saveSelectedQuote?: (quote: BuyTrade) => UnknownAction;
    nextStep: () => void;
};

export type SelectBuyQuoteThunkState = TradingRootState;

export type SelectBuyQuoteThunkDeps = WithServices<QueryClientDep>;

export const selectBuyQuoteThunk = createThunk<
    void,
    SelectBuyQuoteThunkProps,
    { state: SelectBuyQuoteThunkState; extra: SelectBuyQuoteThunkDeps }
>(
    `${TRADING_BUY_THUNK_PREFIX}/selectQuote`,
    async (
        {
            quote,
            quotesRequest: requestedQuotesRequest,
            returnUrl,
            loginRequest,
            saveSelectedQuote = tradingBuyActions.saveSelectedQuote,
            nextStep,
        },
        { dispatch, getState, extra },
    ) => {
        const quotesRequest = requestedQuotesRequest ?? selectTradingBuyQuotesRequest(getState());
        const provider = getCachedBuyProvider(extra.services.queryClient, quote.exchange);

        if (!quotesRequest || !quote.receiveCurrency || !provider) return;

        // empty quoteId means the partner requests login first, requestTrade to get login screen
        if (!quote.quoteId) {
            const response = await tradeApi.doBuyTrade({ trade: quote, returnUrl });

            if (!response) {
                dispatch(
                    logErrorThunk({
                        errorMessage: 'No response from the server',
                        tradingType: 'buy',
                    }),
                );

                return;
            }

            if (response.trade.status === 'LOGIN_REQUEST' && response.tradeForm) {
                loginRequest(response.tradeForm.form);
            }

            return;
        }

        dispatch(saveSelectedQuote(quote));
        dispatch(tradingActions.stopRefetchQuotes());
        nextStep();
    },
);
