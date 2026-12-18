import { type SellFiatTrade } from 'invity-api';

import { type QueryClientDep } from '@suite-common/react-query';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import { TRADING_SELL_THUNK_PREFIX } from '../../constants';
import { getCachedTradingSellProvider } from '../../queries/catalogs/useTradingSellCatalogQuery';
import { tradingSellActions } from '../../reducers/sellReducer';
import { type TradingRootState, tradingActions } from '../../reducers/tradingCommonReducer';
import { selectTradingSellQuotesRequest } from '../../selectors/tradingSelectors';

export type SelectSellQuoteThunkProps = {
    quote: SellFiatTrade;
    nextStep: () => void;
};

export type SelectSellQuoteThunkState = TradingRootState;

export type SelectSellQuoteThunkDeps = WithServices<QueryClientDep>;

export const selectSellQuoteThunk = createThunk<
    void,
    SelectSellQuoteThunkProps,
    { state: SelectSellQuoteThunkState; extra: SelectSellQuoteThunkDeps }
>(
    `${TRADING_SELL_THUNK_PREFIX}/selectQuote`,
    ({ quote, nextStep }, { dispatch, getState, extra }) => {
        const quotesRequest = selectTradingSellQuotesRequest(getState());
        const provider = getCachedTradingSellProvider(extra.services.queryClient, quote.exchange);

        if (!quotesRequest || !provider || !quote.cryptoCurrency) return;

        dispatch(tradingSellActions.saveSelectedQuote(quote));
        dispatch(tradingActions.stopRefetchQuotes());
        nextStep();
    },
);
