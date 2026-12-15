import {
    type DevicePresenceSignals,
    type ReadDevicePresenceSignals,
    geolocationActions,
    geolocationInitialState,
} from '@suite-common/geolocation';
import { mock } from '@trezor/dependency-injection';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import { PRESENCE_CHECK_INTERVAL_MS } from './presenceConstants';
import {
    type InitPresenceDetectionThunkDeps,
    type RunPresenceDetectionThunkState,
    initPresenceDetectionThunk,
    refreshDevicePresenceSignalsThunk,
    runPresenceDetectionThunk,
} from './presenceDetectionThunks';

const mockRefresh = jest.fn();
const mockRefreshResult = jest.fn<Promise<void>, []>(() => Promise.resolve());

jest.mock('./presenceRefreshThunks', () => ({
    refreshPresenceIpCountryThunk: () => {
        mockRefresh();

        return () => mockRefreshResult();
    },
}));

const PRAGUE_CZ: DevicePresenceSignals = {
    timeZone: 'Europe/Prague',
    primaryRegion: 'CZ',
    secondaryRegions: [],
};

const SYDNEY_AU: DevicePresenceSignals = {
    timeZone: 'Australia/Sydney',
    primaryRegion: 'AU',
    secondaryRegions: [],
};

const createDispatch = (deviceSignals: DevicePresenceSignals | null = null) => {
    const state: RunPresenceDetectionThunkState = {
        geolocation: { ...geolocationInitialState, deviceSignals },
    };
    const getState = () => state;
    const readDevicePresenceSignals = mock<ReadDevicePresenceSignals>(() =>
        Promise.resolve(SYDNEY_AU),
    );
    const extra: InitPresenceDetectionThunkDeps = {
        services: { readDevicePresenceSignals },
    };
    const { actions, dispatch } = createMockDispatch({ getState, extra });

    return { actions, dispatch, getState, extra, readDevicePresenceSignals };
};

const getDeviceSignalsActions = (actions: unknown[]) =>
    actions.filter(action => geolocationActions.setDevicePresenceSignals.match(action as never));

describe('presenceDetectionThunks', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        mockRefresh.mockClear();
        mockRefreshResult.mockImplementation(() => Promise.resolve());
    });

    afterEach(() => {
        jest.clearAllTimers();
        jest.useRealTimers();
    });

    it('initPresenceDetectionThunk runs immediately and then on every check interval', async () => {
        const { dispatch, getState, extra, readDevicePresenceSignals } = createDispatch();

        await initPresenceDetectionThunk()(dispatch, getState, extra);

        expect(mockRefresh).toHaveBeenCalledTimes(1);
        expect(readDevicePresenceSignals).toHaveBeenCalledTimes(1);

        await jest.advanceTimersByTimeAsync(PRESENCE_CHECK_INTERVAL_MS);

        expect(mockRefresh).toHaveBeenCalledTimes(2);
        expect(readDevicePresenceSignals).toHaveBeenCalledTimes(2);
    });

    it('refreshDevicePresenceSignalsThunk passes the stored signals to the reader and stores what it reads', async () => {
        const { actions, dispatch, getState, extra, readDevicePresenceSignals } =
            createDispatch(PRAGUE_CZ);

        await refreshDevicePresenceSignalsThunk()(dispatch, getState, extra);

        expect(readDevicePresenceSignals).toHaveBeenCalledWith(PRAGUE_CZ);
        expect(getDeviceSignalsActions(actions)).toEqual([
            geolocationActions.setDevicePresenceSignals(SYDNEY_AU),
        ]);
    });

    it('stores device signals while the IP fetch is still pending', async () => {
        mockRefreshResult.mockImplementation(() => new Promise(() => {}));
        const { actions, dispatch, getState, extra } = createDispatch();

        void runPresenceDetectionThunk()(dispatch, getState, extra);
        await jest.advanceTimersByTimeAsync(0);

        expect(getDeviceSignalsActions(actions)).toHaveLength(1);
    });
});
