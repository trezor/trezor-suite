import { A } from '@mobily/ts-belt';
import { getDefaultStore } from 'jotai';

import {
    type AccountItem,
    type FetchGraphDataParams,
    type FiatGraphPointWithCryptoBalance,
    fetchGraphData,
    getTimeFrameForHistoryHours,
} from '@suite-common/graph';
import { type FetchTransactionsFromNowUntilTimestampThunkState } from '@suite-common/wallet-core';
import { type Dispatch } from '@trezor/redux-utils';
import { createThunk } from '@trezor/redux-utils';

import { accountDetailGraphAtoms } from './accountDetailGraphAtoms';
import {
    type RefetchGraphThunkParams,
    type RefetchGraphThunkResult,
    RefetchGraphThunkStatus,
} from './graphThunkTypes';
import { type TimeframeHoursValue } from './types';
import { checkAndReportGraphError, omitErrorMessageSensitiveData } from './utils';

const GRAPH_MODULE_PREFIX = '@suite-native/graph';
const GRAPH_NOT_AVAILABLE_ERROR_MESSAGE = 'Graph is not available for testnet coins.';

// The app doesn't mount any jotai Provider, so all atoms live in the default store
// and it is safe to write them from outside of React. Do not add a jotai Provider.
const jotaiStore = getDefaultStore();

// Timestamp of the last started fetch, so a finished fetch can detect that it was
// interrupted by a newer one and its result should be thrown away.
let lastFetchTimestamp: number | undefined;

type FetchGraphDataToAtomsParams = {
    accounts: AccountItem[];
    eventsAccount?: AccountItem;
    timeframeHours: TimeframeHoursValue;
    isElectrumBackend: boolean;
    baseCurrencyCode: FetchGraphDataParams['baseCurrencyCode'];
    forceRefetch?: boolean;
    dispatch: Dispatch;
};

const getGraphError = (error: unknown): Error => {
    if (error instanceof Error) {
        return error;
    }

    return new Error(String(error));
};

const fetchGraphDataToAtoms = async ({
    accounts,
    eventsAccount,
    timeframeHours,
    isElectrumBackend,
    baseCurrencyCode,
    forceRefetch,
    dispatch,
}: FetchGraphDataToAtomsParams): Promise<RefetchGraphThunkResult> => {
    const fetchTimestamp = Date.now();
    lastFetchTimestamp = fetchTimestamp;

    const { startOfTimeFrameDate, endOfTimeFrameDate } =
        getTimeFrameForHistoryHours(timeframeHours);

    const { points, events } = await fetchGraphData({
        accounts,
        baseCurrencyCode,
        startOfTimeFrameDate,
        endOfTimeFrameDate,
        eventsAccount,
        isElectrumBackend,
        forceRefetch,
        dispatch,
    });

    if (events) {
        // We need to set events after graph points, othewise it will mess up events randomly
        // because of strange useEffect in AnimatedLineGraph component.
        jotaiStore.set(accountDetailGraphAtoms.graphEventsAtom, events);
    }

    if (lastFetchTimestamp !== fetchTimestamp) {
        return { status: RefetchGraphThunkStatus.Interrupted };
    }

    // The account detail graph has a single account, so its points carry the crypto balance.
    jotaiStore.set(
        accountDetailGraphAtoms.graphPointsAtom,
        points as FiatGraphPointWithCryptoBalance[],
    );

    return { status: RefetchGraphThunkStatus.Fetched };
};

type RefetchGraphThunkState = FetchTransactionsFromNowUntilTimestampThunkState;

export const refetchGraphThunk = createThunk<
    RefetchGraphThunkResult,
    RefetchGraphThunkParams,
    { rejectValue: string; state: RefetchGraphThunkState }
>(`${GRAPH_MODULE_PREFIX}/refetchGraph`, async (params, { dispatch, rejectWithValue }) => {
    const {
        accounts,
        eventsAccount,
        timeframeHours,
        isElectrumBackend,
        baseCurrencyCode,
        forceRefetch,
    } = params;

    if (A.isEmpty(accounts)) {
        return rejectWithValue(GRAPH_NOT_AVAILABLE_ERROR_MESSAGE);
    }

    try {
        return await fetchGraphDataToAtoms({
            accounts,
            eventsAccount,
            timeframeHours,
            isElectrumBackend,
            baseCurrencyCode,
            forceRefetch,
            dispatch,
        });
    } catch (error) {
        // Preserve the stack trace in the local console while storing only a sanitized message.
        console.warn(error);

        const graphError = getGraphError(error);
        checkAndReportGraphError(graphError);

        return rejectWithValue(omitErrorMessageSensitiveData(graphError.message));
    }
});
