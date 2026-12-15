import { type TorRootState, TorStatus, torActions, torReducer } from '@suite/tor';

import { presenceTorMiddleware } from './presenceTorMiddleware';

const mockRefetchThunk = jest.fn();

jest.mock('@suite-common/geolocation', () => ({
    refetchCountryCodeThunk: () => mockRefetchThunk,
}));

const changeTorStatus = (previous: TorStatus, next: TorStatus) => {
    let state: TorRootState = { tor: { torStatus: previous, torBootstrap: null } };
    const dispatch = jest.fn();
    const action = torActions.setTorStatus(next);

    presenceTorMiddleware({ dispatch, getState: () => state })(() => {
        state = { tor: torReducer(state.tor, action) };

        return action;
    })(action);

    return dispatch;
};

describe('presenceTorMiddleware', () => {
    it.each([
        [TorStatus.Enabling, TorStatus.Enabled],
        [TorStatus.Enabling, TorStatus.Slow],
        [TorStatus.Disabling, TorStatus.Disabled],
        [TorStatus.Error, TorStatus.Disabled],
    ])('refetches the IP country when Tor goes from %s to %s', (previous, next) => {
        const dispatch = changeTorStatus(previous, next);

        expect(dispatch).toHaveBeenCalledTimes(1);
        expect(dispatch).toHaveBeenCalledWith(mockRefetchThunk);
    });

    it.each([
        [TorStatus.Disabled, TorStatus.Disabled],
        [TorStatus.Disabled, TorStatus.Enabling],
        [TorStatus.Enabled, TorStatus.Slow],
        [TorStatus.Enabled, TorStatus.Disabling],
        [TorStatus.Enabling, TorStatus.Error],
    ])('keeps the IP country when Tor goes from %s to %s', (previous, next) => {
        expect(changeTorStatus(previous, next)).not.toHaveBeenCalled();
    });
});
