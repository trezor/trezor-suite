import { type ExchangeTrade } from 'invity-api';

import { type QueryClientDep } from '@suite-common/react-query';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import { TRADING_EXCHANGE_THUNK_PREFIX } from '../../constants';
import { getCachedTradingExchangeProvider } from '../../queries/catalogs/useTradingExchangeCatalogQuery';
import { tradingExchangeActions } from '../../reducers/exchangeReducer';
import { type TradingRootState, tradingActions } from '../../reducers/tradingCommonReducer';
import { requiresTokenApproval } from '../../utils/exchange/exchangeUtils';

export type SelectExchangeQuoteThunkProps = {
    quote: ExchangeTrade;
    nextStep: () => void;
};

export type SelectExchangeQuoteThunkState = TradingRootState;

export type SelectExchangeQuoteThunkDeps = WithServices<QueryClientDep>;

export const selectExchangeQuoteThunk = createThunk<
    void,
    SelectExchangeQuoteThunkProps,
    { state: SelectExchangeQuoteThunkState; extra: SelectExchangeQuoteThunkDeps }
>(`${TRADING_EXCHANGE_THUNK_PREFIX}/selectQuote`, ({ quote, nextStep }, { dispatch, extra }) => {
    const provider = getCachedTradingExchangeProvider(extra.services.queryClient, quote.exchange);

    if (!provider || !quote.send || !quote.receive) {
        return;
    }

    // DEX ERC-20 swaps use preselectedQuote on approval screens until CONFIRM / SIGN_DATA.
    // Native / no-approval DEX goes straight to preview and must be persisted as selectedQuote.
    if (
        !quote.isDex ||
        quote.status === 'CONFIRM' ||
        quote.status === 'SIGN_DATA' ||
        !requiresTokenApproval(quote)
    ) {
        dispatch(tradingExchangeActions.saveSelectedQuote(quote));
    }

    dispatch(tradingActions.stopRefetchQuotes());
    nextStep();
});
