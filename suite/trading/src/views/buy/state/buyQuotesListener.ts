import {
    type ThunkDispatch,
    type UnknownAction,
    createListenerMiddleware,
    isAnyOf,
} from '@reduxjs/toolkit';

import {
    TRADE_API_RELOAD_QUOTES_AFTER_SECONDS,
    buyThunks,
    selectTradingQuoteRefetchingState,
    tradingActions,
    tradingBuyActions,
} from '@suite-common/trading';

import {
    type BuyFormSelectorState,
    selectBuyFormIsOpen,
    selectBuyFormQuotesRequest,
    selectBuyFormQuotesRequestKey,
} from './buyFormSelectors';
import { buyFormActions } from './buyFormSlice';

const BUY_QUOTES_DEBOUNCE_MS = 300;

type BuyQuotesListenerDispatch = ThunkDispatch<
    BuyFormSelectorState,
    Record<never, never>,
    UnknownAction
>;

export const buyQuotesListenerMiddleware = createListenerMiddleware<
    BuyFormSelectorState,
    BuyQuotesListenerDispatch
>();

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
    predicate: (_action, currentState, previousState) =>
        selectBuyFormQuotesRequestKey(currentState) !==
        selectBuyFormQuotesRequestKey(previousState),
    effect: async (action, api) => {
        api.cancelActiveListeners();

        const request = selectBuyFormQuotesRequest(api.getState());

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

        let currentRequest = selectBuyFormQuotesRequest(api.getState());

        while (currentRequest) {
            const quotesRequest = api.dispatch(buyThunks.handleRequestThunk(currentRequest));
            const abortQuotesRequest = () => quotesRequest.abort();
            api.signal.addEventListener('abort', abortQuotesRequest, { once: true });
            await quotesRequest;
            api.signal.removeEventListener('abort', abortQuotesRequest);

            if (api.signal.aborted) {
                return;
            }

            api.dispatch(buyFormActions.quotesFetchFinished());

            if (selectTradingQuoteRefetchingState(api.getState()).status !== 'running') {
                return;
            }

            await api.delay(TRADE_API_RELOAD_QUOTES_AFTER_SECONDS * 1000);
            api.dispatch(buyFormActions.quotesFetchStarted());
            currentRequest = selectBuyFormQuotesRequest(api.getState());
        }

        api.dispatch(buyFormActions.quotesFetchFinished());
    },
});
