import { isAnyOf } from '@reduxjs/toolkit';

import {
    deviceActions,
    selectIsPortfolioTrackerDevice,
    selectSelectedDevice,
} from '@suite-common/device';
import { geolocationActions, selectCountryCode } from '@suite-common/geolocation';
import {
    forwardMessageIntent,
    getMessageIntent,
    initMessageSystemThunk,
    provideMessageContext,
} from '@suite-common/message-system';
import { changeNetworks } from '@suite-common/wallet-core';
import { selectDeviceEnabledDiscoveryNetworkSymbols } from '@suite-native/discovery';
import { createMiddleware } from '@trezor/redux-utils';

const isAnyOfMessageSystemAffectingActions = isAnyOf(
    initMessageSystemThunk.pending,
    deviceActions.selectDevice,
    deviceActions.connectDevice,
    changeNetworks,
    geolocationActions.setCountryCode,
);

export const messageSystemMiddleware = createMiddleware((action, { next, dispatch, getState }) => {
    // The action has to be handled by the reducer first to apply its
    // changes first, because this middleware expects already updated state.
    next(action);
    const intent = getMessageIntent(action);
    if (intent) dispatch(forwardMessageIntent(intent));

    const addedExperiment =
        intent?.kind === 'addExperiment' ? intent.payload.experiment.id : undefined;
    if (addedExperiment || isAnyOfMessageSystemAffectingActions(action)) {
        const device = selectIsPortfolioTrackerDevice(getState())
            ? undefined
            : selectSelectedDevice(getState());
        const enabledNetworks = selectDeviceEnabledDiscoveryNetworkSymbols(getState());
        const countryCode = selectCountryCode(getState());

        const validationParams = {
            device,
            settings: {
                tor: false, // not supported in suite-native
                enabledNetworks,
            },
            countryCode,
        };
        dispatch(provideMessageContext(validationParams, addedExperiment));
    }

    return action;
});
