import { useSelector } from 'react-redux';

import { isFulfilled } from '@reduxjs/toolkit';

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
} from '../../forms/sell/sellFormSelectors';

type SellFormComposeInputs = NonNullable<ReturnType<typeof selectSellFormComposeInputs>>;

const COMPOSE_QUERY_KEY = [...tradingQueryKeys.all(), 'compose', 'sell'] as const;

const composeSellForm = async (dispatch: Dispatch, inputs: SellFormComposeInputs) => {
    const result = await dispatch(
        composeSendFormTransactionFeeLevelsThunk({
            formState: getSellFormComposeFormState(inputs),
            composeContext: getSellFormComposeContext(inputs),
        }),
    );

    return getSellFormComposeResult(isFulfilled(result) ? result.payload : undefined, inputs);
};

export const useSellFormCompose = () => {
    const { dispatch } = useServices(injectDispatch);
    const { quote, quotesUpdatedAt, areQuotesLoaded } = useSellFormQuote();
    const feeEstimate = useSellFormFeeEstimate();
    const inputs = useSelector(
        (state: SellFormComposeSelectorState) =>
            areQuotesLoaded && feeEstimate
                ? selectSellFormComposeInputs(state, quote, feeEstimate, quotesUpdatedAt)
                : undefined,
        (previous, next) => previous?.key === next?.key,
    );

    const debouncedQuotesRequest = useSelector(selectSellFormDebouncedQuotesRequest);

    // eslint-disable-next-line @tanstack/query/exhaustive-deps -- cache identity is the key of the inputs
    const { data, isFetching, isPlaceholderData, refetch } = useQuery({
        queryKey: [...COMPOSE_QUERY_KEY, debouncedQuotesRequest, inputs?.key],
        queryFn: inputs ? () => composeSellForm(dispatch, inputs) : skipToken,
        ...SELL_COMPOSE_QUERY_CONFIG,
        placeholderData: (previous, previousQuery) =>
            inputs &&
            deepEqual(previousQuery?.queryKey[COMPOSE_QUERY_KEY.length], debouncedQuotesRequest)
                ? previous
                : undefined,
    });

    return {
        composed: isPlaceholderData ? undefined : data?.composed,
        error: data?.error,
        hasFailed: !!data?.hasFailed,
        isComposing: isFetching,
        retry: refetch,
    };
};
