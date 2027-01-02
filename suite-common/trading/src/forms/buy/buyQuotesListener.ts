import { type Dispatch, type ListenerMiddlewareInstance, isAnyOf } from '@reduxjs/toolkit';
import { type BuyTradeQuoteRequest } from 'invity-api';

import { updateFiatRatesThunk } from '@suite-common/wallet-core';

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
import {
    type TradingFormsListenerDeps,
    startQuotesRequestListening,
} from '../quotesRequestListener';

export type BuyQuotesListenerReceiveSelectors<TState extends BuyFormSelectorState> = Pick<
    BuyFormReceiveSelectors<TState>,
    'selectBuyFormReceiveAccount' | 'selectBuyFormRequestReceiveAddress'
>;

export const startBuyQuotesListening = <TState extends BuyFormSelectorState>(
    middleware: ListenerMiddlewareInstance<TState, Dispatch>,
    getExtra: () => TradingFormsListenerDeps | null,
    receiveSelectors: BuyQuotesListenerReceiveSelectors<TState>,
) => {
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

    startQuotesRequestListening(middleware, {
        selectRequestKey: selectQuotesRequestKey,
        getRequest: state => {
            const request = getQuotesRequest(state);

            return (
                request && {
                    request,
                    receiveAccountKey: receiveSelectors.selectBuyFormReceiveAccount(state)?.key,
                }
            );
        },
        selectIsAmountInSats: selectBuyFormIsAmountInSats,
        selectNetworkSymbol: selectBuyFormNetworkSymbol,
        isDebouncedChange: isAnyOf(buyFormActions.amountChanged, updateFiatRatesThunk.fulfilled),
        actions: buyFormActions,
    });
};
