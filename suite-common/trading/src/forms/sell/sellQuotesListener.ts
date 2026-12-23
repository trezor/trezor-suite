import { type Dispatch, createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit';

import { type QueryClient, type QueryClientDep } from '@suite-common/react-query';
import { setBitcoinAmountUnits, updateFiatRatesThunk } from '@suite-common/wallet-core';
import { type WithServices } from '@trezor/redux-utils';

import {
    type SellFormSelectorState,
    selectSellFormAccount,
    selectSellFormIsAmountInSats,
    selectSellFormNetworkSymbol,
    selectSellFormQuotesRequest,
    selectSellFormQuotesRequestKey,
} from './sellFormSelectors';
import { sellFormActions } from './sellFormSlice';
import { TRADING_QUOTES_DEBOUNCE_MS } from '../../constants';
import { getCachedTradingSellCatalog } from '../../queries/catalogs/useTradingSellCatalogQuery';
import { getNetworkDecimalsWithFallback } from '../../utils';

export type SellQuotesListenerDeps = WithServices<QueryClientDep>;

const isDebouncedQuotesChange = isAnyOf(
    sellFormActions.amountChanged,
    updateFiatRatesThunk.fulfilled,
);

const getCachedSellCatalog = (queryClient: QueryClient | undefined) =>
    queryClient ? getCachedTradingSellCatalog(queryClient) : undefined;

// TODO: the debounce effect repeats buyQuotesListener. Share it once the sell form composes the
// transaction and fills Max (#36644, #36646), which change when its quotes may load.
export const prepareSellQuotesListenerMiddleware = <TState extends SellFormSelectorState>(
    getExtra: () => SellQuotesListenerDeps | null,
) => {
    const sellQuotesListenerMiddleware = createListenerMiddleware<TState, Dispatch>();
    const getSellCatalog = () => getCachedSellCatalog(getExtra()?.services.queryClient);

    const selectQuotesRequestKey = (state: TState) =>
        selectSellFormQuotesRequestKey(state, getSellCatalog());

    sellQuotesListenerMiddleware.startListening({
        actionCreator: setBitcoinAmountUnits,
        effect: (_action, api) => {
            const isAmountInSats = selectSellFormIsAmountInSats(api.getState());

            if (isAmountInSats === selectSellFormIsAmountInSats(api.getOriginalState())) {
                return;
            }

            api.dispatch(
                sellFormActions.cryptoAmountUnitChanged({
                    isAmountInSats,
                    decimals: getNetworkDecimalsWithFallback(
                        selectSellFormNetworkSymbol(api.getState()),
                    ),
                }),
            );
        },
    });

    sellQuotesListenerMiddleware.startListening({
        predicate: (_action, currentState, previousState) =>
            selectQuotesRequestKey(currentState) !== selectQuotesRequestKey(previousState),
        effect: async (action, api) => {
            api.cancelActiveListeners();

            const request = selectSellFormQuotesRequest(api.getState(), getSellCatalog());
            const account = selectSellFormAccount(api.getState());

            if (!request || !account) {
                api.dispatch(sellFormActions.quotesRequestDebounced(undefined));

                return;
            }

            if (isDebouncedQuotesChange(action)) {
                api.dispatch(sellFormActions.quotesDebounceStarted());
                await api.delay(TRADING_QUOTES_DEBOUNCE_MS);
            }

            api.dispatch(
                sellFormActions.quotesRequestDebounced({ request, accountKey: account.key }),
            );
        },
    });

    return sellQuotesListenerMiddleware.middleware;
};
