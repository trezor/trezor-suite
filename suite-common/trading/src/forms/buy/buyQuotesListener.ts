import { type Dispatch, createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit';
import { type BuyTradeQuoteRequest } from 'invity-api';

import { type QueryClientDep } from '@suite-common/react-query';
import { setBitcoinAmountUnits, updateFiatRatesThunk } from '@suite-common/wallet-core';
import { type WithServices } from '@trezor/redux-utils';

import { getCachedBuyFormAsset, getCachedBuyFormBuyInfo } from './buyFormCatalogs';
import {
    type BuyFormSelectorState,
    selectBuyFormIsAmountInSats,
    selectBuyFormNetworkSymbol,
    selectBuyFormQuotesRequest,
    selectBuyFormQuotesRequestKey,
} from './buyFormSelectors';
import { buyFormActions } from './buyFormSlice';
import { type BuyFormReceiveSelectors } from './createBuyFormReceiveSelectors';
import { tradingBuyActions } from '../../reducers/buyReducer';
import { getNetworkDecimalsWithFallback } from '../../utils';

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

export const prepareBuyQuotesListenerMiddleware = <TState extends BuyFormSelectorState>(
    getExtra: () => BuyQuotesListenerDeps | null,
    receiveSelectors: BuyQuotesListenerReceiveSelectors<TState>,
) => {
    const buyQuotesListenerMiddleware = createListenerMiddleware<TState, Dispatch>();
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
                api.dispatch(buyFormActions.quotesRequestDebounced(undefined));

                return;
            }

            // The buy quotes query fetches whenever the debounced request changes; typing must not.
            if (isDebouncedQuotesChange(action)) {
                api.dispatch(buyFormActions.quotesDebounceStarted());
                await api.delay(BUY_QUOTES_DEBOUNCE_MS);
            }

            api.dispatch(
                buyFormActions.quotesRequestDebounced({
                    request,
                    receiveAccountKey: receiveSelectors.selectBuyFormReceiveAccount(api.getState())
                        ?.key,
                }),
            );
        },
    });

    return buyQuotesListenerMiddleware.middleware;
};
