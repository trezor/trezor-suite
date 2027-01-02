import { useSelector, useStore } from 'react-redux';

import { type Store, isFulfilled } from '@reduxjs/toolkit';

import { skipToken, tradingQueryKeys, useQuery } from '@suite-common/react-query';
import { composeSendFormTransactionFeeLevelsThunk } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { type Dispatch, injectDispatch } from '@trezor/redux-utils';
import { deepEqual } from '@trezor/utils';

import { SELL_COMPOSE_QUERY_CONFIG, useSellFormFeeEstimate } from './useSellFormFeeEstimate';
import { useSellFormQuote } from './useSellFormQuote';
import {
    getSellFormComposeContext,
    getSellFormComposeFormState,
    getSellFormComposeResult,
} from '../../forms/sell/sellFormComposeUtils';
import {
    type SellFormComposeSelectorState,
    selectSellFormComposeInputs,
    selectSellFormDebouncedQuotesRequest,
    selectSellFormIsMax,
    selectSellFormMaxComposeInputs,
} from '../../forms/sell/sellFormSelectors';
import { sellFormActions } from '../../forms/sell/sellFormSlice';

type SellFormComposeInputs = NonNullable<ReturnType<typeof selectSellFormComposeInputs>>;

const COMPOSE_QUERY_KEY = [...tradingQueryKeys.all(), 'compose', 'sell'] as const;
const MAX_COMPOSE_REQUEST = 'max';

type ComposeSellFormParams = {
    store: Store<SellFormComposeSelectorState>;
    dispatch: Dispatch;
    inputs: SellFormComposeInputs;
};

const composeSellForm = async ({ store, dispatch, inputs }: ComposeSellFormParams) => {
    const formState = getSellFormComposeFormState(inputs);
    const result = await dispatch(
        composeSendFormTransactionFeeLevelsThunk({
            formState,
            composeContext: getSellFormComposeContext(inputs),
        }),
    );
    const composeResult = getSellFormComposeResult(
        isFulfilled(result) ? result.payload : undefined,
        inputs,
    );

    if (
        composeResult.maxAmount &&
        selectSellFormMaxComposeInputs(store.getState(), inputs.feeEstimate)?.key === inputs.key
    ) {
        dispatch(sellFormActions.maxAmountComposed({ amount: composeResult.maxAmount }));
    }

    return { ...composeResult, formState };
};

export const useSellFormCompose = () => {
    const store = useStore<SellFormComposeSelectorState>();
    const { dispatch } = useServices(injectDispatch);
    const { quote, quotesUpdatedAt, areQuotesLoaded } = useSellFormQuote();
    const feeEstimate = useSellFormFeeEstimate();
    const inputs = useSelector(
        (state: SellFormComposeSelectorState) =>
            feeEstimate && (areQuotesLoaded || selectSellFormIsMax(state))
                ? selectSellFormComposeInputs(state, quote, feeEstimate, quotesUpdatedAt)
                : undefined,
        (previous, next) => previous?.key === next?.key,
    );

    const debouncedQuotesRequest = useSelector(selectSellFormDebouncedQuotesRequest);
    const composeRequest = inputs?.isMax ? MAX_COMPOSE_REQUEST : debouncedQuotesRequest;

    // eslint-disable-next-line @tanstack/query/exhaustive-deps -- cache identity is the key of the inputs
    const { data, isFetching, isPlaceholderData, refetch } = useQuery({
        queryKey: [...COMPOSE_QUERY_KEY, composeRequest, inputs?.key],
        queryFn: inputs ? () => composeSellForm({ store, dispatch, inputs }) : skipToken,
        ...SELL_COMPOSE_QUERY_CONFIG,
        placeholderData: (previous, previousQuery) =>
            inputs && deepEqual(previousQuery?.queryKey[COMPOSE_QUERY_KEY.length], composeRequest)
                ? previous
                : undefined,
    });

    return {
        composed: isPlaceholderData ? undefined : data?.composed,
        // TEMPORARY: The current confirm screen takes the estimate address from the saved form values. Remove with #36652.
        formState: isPlaceholderData ? undefined : data?.formState,
        error: data?.error,
        hasFailed: !!data?.hasFailed,
        isComposing: isFetching,
        retry: refetch,
    };
};
