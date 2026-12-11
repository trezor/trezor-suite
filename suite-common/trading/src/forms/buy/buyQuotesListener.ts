import {
    type ThunkDispatch,
    type UnknownAction,
    createListenerMiddleware,
    isAnyOf,
} from '@reduxjs/toolkit';

import { type QueryClientDep } from '@suite-common/react-query';
import { getNetwork } from '@suite-common/wallet-config';
import { updateFiatRatesThunk } from '@suite-common/wallet-core';
import { type WithServices } from '@trezor/redux-utils';

import { getCachedBuyFormAsset, getCachedBuyFormBuyInfo } from './buyFormCatalogs';
import {
    type BuyFormSelectorState,
    selectBuyFormIsOpen,
    selectBuyFormQuotesDraft,
    selectBuyFormQuotesRequestKey,
} from './buyFormSelectors';
import { buyFormActions } from './buyFormSlice';
import { TRADE_API_RELOAD_QUOTES_AFTER_SECONDS } from '../../constants';
import { tradingBuyActions } from '../../reducers/buyReducer';
import { tradingActions } from '../../reducers/tradingCommonReducer';
import { selectTradingQuoteRefetchingState } from '../../selectors/tradingSelectors';
import { buyThunks } from '../../thunks/buy';
import { type HandleBuyRequestThunkProps } from '../../types';

const BUY_QUOTES_DEBOUNCE_MS = 300;

export type BuyQuotesListenerDeps = WithServices<QueryClientDep>;

const isDebouncedQuotesChange = isAnyOf(
    buyFormActions.amountChanged,
    updateFiatRatesThunk.fulfilled,
);

type BuyQuotesListenerDispatch = ThunkDispatch<
    BuyFormSelectorState,
    BuyQuotesListenerDeps,
    UnknownAction
>;

export const prepareBuyQuotesListenerMiddleware = (
    getExtra: () => BuyQuotesListenerDeps | null,
) => {
    const buyQuotesListenerMiddleware = createListenerMiddleware<
        BuyFormSelectorState,
        BuyQuotesListenerDispatch
    >();
    const getQueryClient = () => getExtra()?.services.queryClient;

    const selectQuotesRequestKey = (state: BuyFormSelectorState) =>
        selectBuyFormQuotesRequestKey(state, getCachedBuyFormBuyInfo(getQueryClient()));

    const getQuotesRequest = (
        state: BuyFormSelectorState,
    ): HandleBuyRequestThunkProps | undefined => {
        const queryClient = getQueryClient();
        const draft = selectBuyFormQuotesDraft(state, getCachedBuyFormBuyInfo(queryClient));
        const asset = getCachedBuyFormAsset(queryClient, state);

        if (!draft || !asset) {
            return undefined;
        }

        return {
            formValues: { ...draft, cryptoSelect: asset },
            network: getNetwork(asset.networkSymbol),
            // TODO(#36170): follow the sats unit
            shouldSendInSats: false,
        };
    };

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
            selectQuotesRequestKey(currentState) !== selectQuotesRequestKey(previousState),
        effect: async (action, api) => {
            api.cancelActiveListeners();

            const request = getQuotesRequest(api.getState());

            if (!request) {
                if (selectBuyFormIsOpen(api.getState())) {
                    api.dispatch(tradingBuyActions.clearQuotes());
                }
                api.dispatch(tradingActions.stopRefetchQuotes());
                api.dispatch(buyFormActions.quotesFetchFinished());

                return;
            }

            api.dispatch(buyFormActions.quotesFetchStarted());

            if (isDebouncedQuotesChange(action)) {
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
