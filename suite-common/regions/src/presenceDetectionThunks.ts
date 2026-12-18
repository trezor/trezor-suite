import {
    type GeolocationRootState,
    type ReadDevicePresenceSignalsDep,
    geolocationActions,
    selectDevicePresenceSignals,
} from '@suite-common/geolocation';
import { PollingController } from '@suite-common/suite-utils';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import { PRESENCE_CHECK_INTERVAL_MS } from './presenceConstants';
import {
    type RefreshPresenceIpCountryThunkState,
    refreshPresenceIpCountryThunk,
} from './presenceRefreshThunks';

const presencePolling = new PollingController();

export type RefreshDevicePresenceSignalsThunkState = GeolocationRootState;

export type RefreshDevicePresenceSignalsThunkDeps = WithServices<ReadDevicePresenceSignalsDep>;

export const refreshDevicePresenceSignalsThunk = createThunk<
    void,
    void,
    {
        state: RefreshDevicePresenceSignalsThunkState;
        extra: RefreshDevicePresenceSignalsThunkDeps;
    }
>(
    '@suite-common/regions/refreshDevicePresenceSignals',
    async (_, { dispatch, getState, extra }) => {
        const signals = await extra.services.readDevicePresenceSignals(
            selectDevicePresenceSignals(getState()),
        );

        dispatch(geolocationActions.setDevicePresenceSignals(signals));
    },
);

export type RunPresenceDetectionThunkState = RefreshDevicePresenceSignalsThunkState &
    RefreshPresenceIpCountryThunkState;

export type RunPresenceDetectionThunkDeps = RefreshDevicePresenceSignalsThunkDeps;

export const runPresenceDetectionThunk = createThunk<
    void,
    void,
    { state: RunPresenceDetectionThunkState; extra: RunPresenceDetectionThunkDeps }
>('@suite-common/regions/runPresenceDetection', async (_, { dispatch }) => {
    await Promise.all([
        dispatch(refreshDevicePresenceSignalsThunk()),
        dispatch(refreshPresenceIpCountryThunk()),
    ]);
});

export type InitPresenceDetectionThunkState = RunPresenceDetectionThunkState;

export type InitPresenceDetectionThunkDeps = RunPresenceDetectionThunkDeps;

export const initPresenceDetectionThunk = createThunk<
    void,
    void,
    { state: InitPresenceDetectionThunkState; extra: InitPresenceDetectionThunkDeps }
>('@suite-common/regions/initPresenceDetection', async (_, { dispatch }) => {
    const run = async () => {
        await dispatch(runPresenceDetectionThunk());
    };

    await presencePolling.restart(run, PRESENCE_CHECK_INTERVAL_MS);
});
