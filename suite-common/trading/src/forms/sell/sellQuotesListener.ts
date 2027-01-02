import { type Dispatch, type ListenerMiddlewareInstance, isAnyOf } from '@reduxjs/toolkit';

import { type QueryClient } from '@suite-common/react-query';
import { updateFiatRatesThunk } from '@suite-common/wallet-core';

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
import {
    type TradingFormsListenerDeps,
    startQuotesRequestListening,
} from '../quotesRequestListener';

const getCachedSellCatalog = (queryClient: QueryClient | undefined) =>
    queryClient ? getCachedTradingSellCatalog(queryClient) : undefined;

export const startSellQuotesListening = <TState extends SellFormSelectorState>(
    middleware: ListenerMiddlewareInstance<TState, Dispatch>,
    getExtra: () => TradingFormsListenerDeps | null,
) => {
    const getSellCatalog = () => getCachedSellCatalog(getExtra()?.services.queryClient);

    const getRequest = (state: TState): SellFormDebouncedQuotesRequest | undefined => {
        const request = selectSellFormQuotesRequest(state, getSellCatalog());
        const account = selectSellFormAccount(state);

        return request && account ? { request, accountKey: account.key } : undefined;
    };

    startQuotesRequestListening(middleware, {
        selectRequestKey: state => selectSellFormQuotesRequestKey(state, getSellCatalog()),
        getRequest,
        selectIsAmountInSats: selectSellFormIsAmountInSats,
        selectNetworkSymbol: selectSellFormNetworkSymbol,
        isDebouncedChange: isAnyOf(
            sellFormActions.amountChanged,
            sellFormActions.fractionApplied,
            updateFiatRatesThunk.fulfilled,
        ),
        actions: sellFormActions,
    });
};
