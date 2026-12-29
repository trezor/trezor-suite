import { type Dispatch, createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit';

import { type QueryClient, type QueryClientDep } from '@suite-common/react-query';
import { updateFiatRatesThunk } from '@suite-common/wallet-core';
import { type WithServices } from '@trezor/redux-utils';

import {
    type SellFormSelectorState,
    selectSellFormAccount,
    selectSellFormIsAmountInSats,
    selectSellFormNetworkSymbol,
    selectSellFormQuotesRequest,
    selectSellFormQuotesRequestKey,
} from './sellFormSelectors';
import { type SellFormDebouncedQuotesRequest, sellFormActions } from './sellFormSlice';
import { getCachedTradingSellCatalog } from '../../queries/catalogs/useTradingSellCatalogQuery';
import { startQuotesRequestListening } from '../quotesRequestListener';

export type SellQuotesListenerDeps = WithServices<QueryClientDep>;

const getCachedSellCatalog = (queryClient: QueryClient | undefined) =>
    queryClient ? getCachedTradingSellCatalog(queryClient) : undefined;

export const prepareSellQuotesListenerMiddleware = <TState extends SellFormSelectorState>(
    getExtra: () => SellQuotesListenerDeps | null,
) => {
    const sellQuotesListenerMiddleware = createListenerMiddleware<TState, Dispatch>();
    const getSellCatalog = () => getCachedSellCatalog(getExtra()?.services.queryClient);

    const getRequest = (state: TState): SellFormDebouncedQuotesRequest | undefined => {
        const request = selectSellFormQuotesRequest(state, getSellCatalog());
        const account = selectSellFormAccount(state);

        return request && account ? { request, accountKey: account.key } : undefined;
    };

    startQuotesRequestListening(sellQuotesListenerMiddleware, {
        selectRequestKey: state => selectSellFormQuotesRequestKey(state, getSellCatalog()),
        getRequest,
        selectIsAmountInSats: selectSellFormIsAmountInSats,
        selectNetworkSymbol: selectSellFormNetworkSymbol,
        isDebouncedChange: isAnyOf(sellFormActions.amountChanged, updateFiatRatesThunk.fulfilled),
        actions: sellFormActions,
    });

    return sellQuotesListenerMiddleware.middleware;
};
