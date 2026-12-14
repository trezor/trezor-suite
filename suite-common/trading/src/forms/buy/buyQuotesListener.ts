import {
    type ThunkDispatch,
    type UnknownAction,
    createListenerMiddleware,
    isAnyOf,
} from '@reduxjs/toolkit';

import { type QueryClientDep } from '@suite-common/react-query';
import { type WithServices } from '@trezor/redux-utils';

import { getCachedBuyFormCatalogs } from './buyFormCatalogs';
import {
    type BuyFormSelectorState,
    selectBuyFormIsOpen,
    selectBuyFormQuotesRequest,
    selectBuyFormQuotesRequestKey,
} from './buyFormSelectors';
import { buyFormActions } from './buyFormSlice';
import { TRADE_API_RELOAD_QUOTES_AFTER_SECONDS } from '../../constants';
import { tradingBuyActions } from '../../reducers/buyReducer';
import { tradingActions } from '../../reducers/tradingCommonReducer';
import { selectTradingQuoteRefetchingState } from '../../selectors/tradingSelectors';
import { buyThunks } from '../../thunks/buy';

const BUY_QUOTES_DEBOUNCE_MS = 300;

type BuyQuotesListenerDispatch = ThunkDispatch<
    BuyFormSelectorState,
    Record<never, never>,
    UnknownAction
>;

export type BuyQuotesListenerDeps = WithServices<QueryClientDep>;

export const prepareBuyQuotesListenerMiddleware = (
    getExtra: () => BuyQuotesListenerDeps | null,
) => {
    const buyQuotesListenerMiddleware = createListenerMiddleware<
        BuyFormSelectorState,
        BuyQuotesListenerDispatch
    >();
    const getCatalogs = () => getCachedBuyFormCatalogs(getExtra()?.services.queryClient);

    buyQuotesListenerMiddleware.startListening({
        matcher: isAnyOf(
            buyFormActions.assetChanged,
            buyFormActions.fiatCurrencyChanged,
            buyFormActions.countryChanged,
            buyFormActions.countrySubdivisionChanged,
        ),
        effect: (_action, api) => {
            api.dispatch(tradingBuyActions.setAmountLimits(undefined));
        },
    });

    buyQuotesListenerMiddleware.startListening({
        predicate: (_action, currentState, previousState) => {
            const catalogs = getCatalogs();

            return (
                selectBuyFormQuotesRequestKey(currentState, catalogs) !==
                selectBuyFormQuotesRequestKey(previousState, catalogs)
            );
        },
        effect: async (action, api) => {
            api.cancelActiveListeners();

            const request = selectBuyFormQuotesRequest(api.getState(), getCatalogs());

            if (!request) {
                if (selectBuyFormIsOpen(api.getState())) {
                    api.dispatch(tradingBuyActions.clearQuotes());
                }
                api.dispatch(tradingActions.stopRefetchQuotes());
                api.dispatch(buyFormActions.quotesFetchFinished());

                return;
            }

            api.dispatch(buyFormActions.quotesFetchStarted());

            if (buyFormActions.amountChanged.match(action)) {
                await api.delay(BUY_QUOTES_DEBOUNCE_MS);
            }

            const fetchQuotes = async () => {
                const quotesRequest = api.dispatch(buyThunks.handleRequestThunk(request));
                const abortQuotesRequest = () => quotesRequest.abort();
                api.signal.addEventListener('abort', abortQuotesRequest, { once: true });
                await api.pause(quotesRequest);
                api.signal.removeEventListener('abort', abortQuotesRequest);
                api.dispatch(buyFormActions.quotesFetchFinished());
            };

            await fetchQuotes();

            while (selectTradingQuoteRefetchingState(api.getState()).status === 'running') {
                await api.delay(TRADE_API_RELOAD_QUOTES_AFTER_SECONDS * 1000);
                api.dispatch(buyFormActions.quotesFetchStarted());
                await fetchQuotes();
            }
        },
    });

    return buyQuotesListenerMiddleware.middleware;
};
