import { type Dispatch, createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit';
import { type BuyTradeQuoteRequest } from 'invity-api';

import { type QueryClientDep } from '@suite-common/react-query';
import { updateFiatRatesThunk } from '@suite-common/wallet-core';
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
import { startQuotesRequestListening } from '../quotesRequestListener';

export type BuyQuotesListenerDeps = WithServices<QueryClientDep>;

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

    startQuotesRequestListening(buyQuotesListenerMiddleware, {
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

    return buyQuotesListenerMiddleware.middleware;
};
