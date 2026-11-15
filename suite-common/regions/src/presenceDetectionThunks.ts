import { PollingController } from '@suite-common/suite-utils';
import { createThunk } from '@trezor/redux-utils';

import { PRESENCE_CHECK_INTERVAL_MS } from './presenceConstants';
import {
    type RefreshPresenceIpCountryThunkState,
    refreshPresenceIpCountryThunk,
} from './presenceRefreshThunks';

const presencePolling = new PollingController();

export type RunPresenceDetectionThunkState = RefreshPresenceIpCountryThunkState;

export const runPresenceDetectionThunk = createThunk<
    void,
    void,
    { state: RunPresenceDetectionThunkState }
>('@suite-common/regions/runPresenceDetection', async (_, { dispatch }) => {
    await dispatch(refreshPresenceIpCountryThunk());
});

export type InitPresenceDetectionThunkState = RunPresenceDetectionThunkState;

export const initPresenceDetectionThunk = createThunk<
    void,
    void,
    { state: InitPresenceDetectionThunkState }
>('@suite-common/regions/initPresenceDetection', async (_, { dispatch }) => {
    const run = async () => {
        await dispatch(runPresenceDetectionThunk());
    };

    await presencePolling.restart(run, PRESENCE_CHECK_INTERVAL_MS);
});
