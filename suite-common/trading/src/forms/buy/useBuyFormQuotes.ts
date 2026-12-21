import { useEffect, useState } from 'react';
import { useSelector, useStore } from 'react-redux';

import { injectQueryClient, useQuery } from '@suite-common/react-query';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { resolveAfter } from '@trezor/utils';

import { getCachedBuyFormBuyInfo } from './buyFormCatalogs';
import {
    type BuyFormSelectorState,
    selectBuyForm,
    selectBuyFormInstanceId,
} from './buyFormSelectors';
import { buyFormActions } from './buyFormSlice';
import { applyBuyQuotesThunk, openBuyFormThunk } from './buyFormThunks';
import { type BuyFormReceiveSelectors } from './createBuyFormReceiveSelectors';
import { areBuyQuotesReady, useBuyQuotesQueryOptions } from '../../queries/buy/buyQuotesQuery';
import { useBuyCatalogQuery } from '../../queries/catalogs/useBuyCatalogQuery';
import {
    getCachedTradingInfoCatalog,
    useTradingInfoCatalogQuery,
} from '../../queries/catalogs/useTradingInfoCatalogQuery';

const BUY_QUOTES_DEBOUNCE_MS = 300;

const createAmountDebounce = () => {
    let previousAmount: string | undefined;

    return (amount: string | undefined, signal?: AbortSignal) => {
        const changed = previousAmount !== undefined && previousAmount !== amount;
        previousAmount = amount;

        if (changed && signal) {
            return resolveAfter(BUY_QUOTES_DEBOUNCE_MS, signal);
        }
    };
};

const useBuyQuotesParams = <TState extends BuyFormSelectorState>(
    selectParams: BuyFormReceiveSelectors<TState>['selectBuyQuotesParams'],
) => {
    const { data: buy } = useBuyCatalogQuery({ enabled: false });
    const { data: info } = useTradingInfoCatalogQuery({ enabled: false });

    return useSelector((state: TState) => selectParams(state, buy?.buyInfo, info));
};

export const useBuyQuotesData = <TState extends BuyFormSelectorState>(
    selectParams: BuyFormReceiveSelectors<TState>['selectBuyQuotesParams'],
) => {
    const params = useBuyQuotesParams(selectParams);
    const { data, status, fetchStatus, isPlaceholderData, isError } = useQuery({
        ...useBuyQuotesQueryOptions(params),
        enabled: false,
        placeholderData: (previous, query) =>
            params && query?.state.status === 'success' ? previous : undefined,
    });

    return {
        data: isError ? undefined : data,
        isLoading:
            !!params &&
            !isError &&
            (isPlaceholderData || !areBuyQuotesReady({ status, fetchStatus })),
        isError,
    };
};

export const useBuyFormQuotes = <TState extends BuyFormSelectorState>(
    selectParams: BuyFormReceiveSelectors<TState>['selectBuyQuotesParams'],
) => {
    const store = useStore<TState>();
    const { dispatch, queryClient } = useServices(injectDispatch, injectQueryClient);
    const instanceId = useSelector(selectBuyFormInstanceId);
    const params = useBuyQuotesParams(selectParams);
    const [debounceAmount] = useState(createAmountDebounce);
    const { data, error } = useQuery(useBuyQuotesQueryOptions(params, debounceAmount));

    // A fresh cache hit changes the current offers without running the query function.
    useEffect(() => {
        const state = store.getState();
        const form = selectBuyForm(state);
        if (instanceId !== form.instanceId) {
            return;
        }

        const current = selectParams(
            state,
            getCachedBuyFormBuyInfo(queryClient),
            getCachedTradingInfoCatalog(queryClient),
        );
        if (params !== current) {
            return;
        }

        if (!params) {
            debounceAmount(form.isOpen ? form.amount : undefined);
            if (form.isOpen && form.selectedQuote) {
                dispatch(buyFormActions.quoteUpdated(undefined));
            }
        } else if (data || error) {
            dispatch(applyBuyQuotesThunk(params));
        }
    }, [
        params,
        selectParams,
        instanceId,
        data,
        error,
        store,
        queryClient,
        dispatch,
        debounceAmount,
    ]);
};

export const useBuyFormLifecycle = <TState extends BuyFormSelectorState>(
    selectParams: BuyFormReceiveSelectors<TState>['selectBuyQuotesParams'],
) => {
    const { dispatch } = useServices(injectDispatch);

    useBuyFormQuotes(selectParams);

    useEffect(() => {
        dispatch(openBuyFormThunk());

        return () => {
            dispatch(buyFormActions.closed());
        };
    }, [dispatch]);
};
