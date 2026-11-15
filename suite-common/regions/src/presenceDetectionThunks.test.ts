import { geolocationInitialState } from '@suite-common/geolocation';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import { PRESENCE_CHECK_INTERVAL_MS } from './presenceConstants';
import {
    type RunPresenceDetectionThunkState,
    initPresenceDetectionThunk,
} from './presenceDetectionThunks';

const mockRefresh = jest.fn();

jest.mock('./presenceRefreshThunks', () => ({
    refreshPresenceIpCountryThunk: () => {
        mockRefresh();

        return () => Promise.resolve();
    },
}));

const state: RunPresenceDetectionThunkState = {
    geolocation: geolocationInitialState,
};

const createDispatch = () => {
    const getState = () => state;
    const { dispatch } = createMockDispatch({ getState });

    return { dispatch, getState };
};

describe('presenceDetectionThunks', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        mockRefresh.mockClear();
    });

    afterEach(() => {
        jest.clearAllTimers();
        jest.useRealTimers();
    });

    it('initPresenceDetectionThunk runs immediately and then on every check interval', async () => {
        const { dispatch, getState } = createDispatch();

        await initPresenceDetectionThunk()(dispatch, getState, {});

        expect(mockRefresh).toHaveBeenCalledTimes(1);

        await jest.advanceTimersByTimeAsync(PRESENCE_CHECK_INTERVAL_MS);

        expect(mockRefresh).toHaveBeenCalledTimes(2);
    });
});
