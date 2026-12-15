import { isAnyOf } from '@reduxjs/toolkit';

import {
    deviceActions,
    selectDeviceByKey,
    selectIsPortfolioTrackerDevice,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { geolocationActions, selectCountryCode } from '@suite-common/geolocation';
import {
    categorizeMessages,
    getValidExperimentIds,
    getValidMessages,
    initMessageSystemThunk,
    messageSystemActions,
    selectMessageSystemConfig,
} from '@suite-common/message-system';
import { changeNetworks } from '@suite-common/wallet-core';
import { selectDeviceEnabledDiscoveryNetworkSymbols } from '@suite-native/discovery';
import { createMiddleware } from '@trezor/redux-utils';

const isAnyOfMessageSystemAffectingActions = isAnyOf(
    initMessageSystemThunk.pending,
    messageSystemActions.fetchSuccessUpdate,
    messageSystemActions.addMessage,
    messageSystemActions.removeMessage,
    messageSystemActions.addExperiment,
    messageSystemActions.removeExperiment,
    deviceActions.selectDevice,
    deviceActions.connectDevice,
    changeNetworks,
    geolocationActions.setCountryCode,
);

export const messageSystemMiddleware = createMiddleware((action, { next, dispatch, getState }) => {
    // The action has to be handled by the reducer first to apply its
    // changes first, because this middleware expects already updated state.
    next(action);

    if (isAnyOfMessageSystemAffectingActions(action)) {
        const config = selectMessageSystemConfig(getState());
        const selectedDeviceKey = selectSelectedDeviceKey(getState());
        const device = selectIsPortfolioTrackerDevice(getState(), selectedDeviceKey)
            ? undefined
            : selectDeviceByKey(getState(), selectedDeviceKey);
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
        const validMessages = getValidMessages(config, validationParams);
        const validExperimentIds = getValidExperimentIds(config, validationParams);

        const categorizedValidMessages = categorizeMessages(validMessages);

        dispatch(messageSystemActions.updateValidMessages(categorizedValidMessages));
        dispatch(messageSystemActions.updateValidExperiments(validExperimentIds));
    }

    return action;
});
