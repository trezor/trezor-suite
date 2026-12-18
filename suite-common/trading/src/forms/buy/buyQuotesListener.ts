import {
    type ThunkDispatch,
    type UnknownAction,
    createListenerMiddleware,
    isAnyOf,
} from '@reduxjs/toolkit';
import { type BuyTradeQuoteRequest } from 'invity-api';

import { type QueryClientDep } from '@suite-common/react-query';
import { setBitcoinAmountUnits, updateFiatRatesThunk } from '@suite-common/wallet-core';
import { type WithServices } from '@trezor/redux-utils';

import { getCachedBuyFormAsset, getCachedBuyFormBuyInfo } from './buyFormCatalogs';
import {
    type BuyFormSelectorState,
    selectBuyFormAmountInput,
    selectBuyFormIsAmountInSats,
    selectBuyFormIsOpen,
    selectBuyFormNetworkSymbol,
    selectBuyFormQuotesRequest,
    selectBuyFormQuotesRequestKey,
} from './buyFormSelectors';
import { buyFormActions } from './buyFormSlice';
import { type BuyFormReceiveSelectors } from './createBuyFormReceiveSelectors';
import { TRADE_API_RELOAD_QUOTES_AFTER_SECONDS } from '../../constants';
import { tradingBuyActions } from '../../reducers/buyReducer';
import { tradingActions } from '../../reducers/tradingCommonReducer';
import { selectTradingQuoteRefetchingState } from '../../selectors/tradingSelectors';
import { buyThunks } from '../../thunks/buy';
import { tradingThunks } from '../../thunks/common';
import { getNetworkDecimalsWithFallback } from '../../utils';
import { quotesReceived } from '../tradingFormsActions';

const BUY_QUOTES_DEBOUNCE_MS = 300;

export type BuyQuotesListenerDeps = WithServices<QueryClientDep>;

const isDebouncedQuotesChange = isAnyOf(
    buyFormActions.amountChanged,
    updateFiatRatesThunk.fulfilled,
);

export type BuyQuotesListenerReceiveSelectors<TState extends BuyFormSelectorState> = Pick<
    BuyFormReceiveSelectors<TState>,
    'selectBuyFormReceiveAccount' | 'selectBuyFormRequestReceiveAddress'
>;

type BuyQuotesListenerDispatch<TState extends BuyFormSelectorState> = ThunkDispatch<
    TState,
    BuyQuotesListenerDeps,
    UnknownAction
>;

export const prepareBuyQuotesListenerMiddleware = <TState extends BuyFormSelectorState>(
    getExtra: () => BuyQuotesListenerDeps | null,
    receiveSelectors: BuyQuotesListenerReceiveSelectors<TState>,
) => {
    const buyQuotesListenerMiddleware = createListenerMiddleware<
        TState,
        BuyQuotesListenerDispatch<TState>
    >();
    const getQueryClient = () => getExtra()?.services.queryClient;

    const selectQuotesRequestKey = (state: TState) =>
        selectBuyFormQuotesRequestKey(
            state,
            getCachedBuyFormBuyInfo(getQueryClient()),
            receiveSelectors.selectBuyFormRequestReceiveAddress(state),
        );

    const getQuotesRequest = (state: TState): BuyTradeQuoteRequest | undefined => {
        const queryClient = getQueryClient();
        const asset = getCachedBuyFormAsset(queryClient, state);

        if (!asset) {
            return undefined;
        }

        return selectBuyFormQuotesRequest(state, {
            buyInfo: getCachedBuyFormBuyInfo(queryClient),
            receiveAddress: receiveSelectors.selectBuyFormRequestReceiveAddress(state),
            receiveCurrency: asset.id,
        });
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
        actionCreator: setBitcoinAmountUnits,
        effect: (_action, api) => {
            const isAmountInSats = selectBuyFormIsAmountInSats(api.getState());

            if (isAmountInSats === selectBuyFormIsAmountInSats(api.getOriginalState())) {
                return;
            }

            api.dispatch(
                buyFormActions.cryptoAmountUnitChanged({
                    isAmountInSats,
                    networkDecimals: getNetworkDecimalsWithFallback(
                        selectBuyFormNetworkSymbol(api.getState()),
                    ),
                }),
            );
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
                // TODO: when the buy quotes query takes over the fetching, clear its request here
                // with `buyFormActions.quotesRequestDebounced(undefined)`, which skips the query.

                return;
            }

            api.dispatch(buyFormActions.quotesFetchStarted());

            // Keep this debounce when the buy quotes query takes over the fetching: the query has
            // none of its own.
            if (isDebouncedQuotesChange(action)) {
                await api.delay(BUY_QUOTES_DEBOUNCE_MS);
            }

            // TODO: Update the query key after debounce.
            const fetchQuotes = async (quotesRequestProps: BuyTradeQuoteRequest) => {
                api.dispatch(
                    tradingThunks.setTradeApiKeyThunk({
                        account:
                            receiveSelectors.selectBuyFormReceiveAccount(api.getState()) ??
                            undefined,
                    }),
                );
                const input = selectBuyFormAmountInput(api.getState());
                const quotesRequest = api.dispatch(
                    buyThunks.handleRequestThunk(quotesRequestProps),
                );
                const abortQuotesRequest = () => quotesRequest.abort();
                api.signal.addEventListener('abort', abortQuotesRequest, { once: true });
                const result = await api.pause(quotesRequest);
                api.signal.removeEventListener('abort', abortQuotesRequest);
                api.dispatch(buyFormActions.quotesFetchFinished());

                if (buyThunks.handleRequestThunk.fulfilled.match(result)) {
                    api.dispatch(
                        quotesReceived({ type: 'buy', count: result.payload.length, input }),
                    );
                }
            };

            await fetchQuotes(request);

            while (selectTradingQuoteRefetchingState(api.getState()).status === 'running') {
                await api.delay(TRADE_API_RELOAD_QUOTES_AFTER_SECONDS * 1000);
                const refreshRequest = getQuotesRequest(api.getState());

                if (refreshRequest) {
                    api.dispatch(buyFormActions.quotesFetchStarted());
                    await fetchQuotes(refreshRequest);
                }
            }
        },
    });

    return buyQuotesListenerMiddleware.middleware;
};
