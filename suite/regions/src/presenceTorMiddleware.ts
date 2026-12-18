import { type TorRootState, selectIsTorDisabled, selectIsTorEnabled, torActions } from '@suite/tor';
import { refetchCountryCodeThunk } from '@suite-common/geolocation';
import { createMiddleware } from '@trezor/redux-utils';

const getTorRouting = (state: TorRootState) => {
    if (selectIsTorEnabled(state)) {
        return 'tor';
    }

    if (selectIsTorDisabled(state)) {
        return 'clearnet';
    }

    return undefined;
};

export const presenceTorMiddleware = createMiddleware((action, { next, dispatch, getState }) => {
    if (!torActions.setTorStatus.match(action)) {
        return next(action);
    }

    const previousRouting = getTorRouting(getState());
    const result = next(action);
    const routing = getTorRouting(getState());

    if (routing && routing !== previousRouting) {
        dispatch(refetchCountryCodeThunk());
    }

    return result;
});
