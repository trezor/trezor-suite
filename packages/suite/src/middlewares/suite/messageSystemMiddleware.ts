import { torActions } from '@suite/tor';
import { deviceActions } from '@suite-common/device';
import { geolocationActions } from '@suite-common/geolocation';
import {
    forwardMessageIntent,
    getMessageIntent,
    initMessageSystemThunk,
    provideMessageContext,
} from '@suite-common/message-system';
import { changeNetworks } from '@suite-common/wallet-core';
import { DEVICE, TRANSPORT } from '@trezor/connect';
import { createMiddleware } from '@trezor/redux-utils';

import { selectMessageSystemValidationParams } from '#src/selectors/suite/selectMessageSystemValidationParams';

// actions which can affect message system messages
const actions: string[] = [
    initMessageSystemThunk.pending.type,
    deviceActions.selectDevice.type,
    torActions.setTorStatus.type,
    changeNetworks.type,
    TRANSPORT.START,
    DEVICE.CONNECT,
    geolocationActions.setCountryCode.type,
];

const messageSystemMiddleware = createMiddleware((action, { next, dispatch, getState }) => {
    next(action);
    const intent = getMessageIntent(action);
    if (intent) dispatch(forwardMessageIntent(intent));

    const addedExperiment =
        intent?.kind === 'addExperiment' ? intent.payload.experiment.id : undefined;
    if (addedExperiment || actions.includes(action.type)) {
        const validationParams = selectMessageSystemValidationParams(getState());

        dispatch(provideMessageContext(validationParams, addedExperiment));
    }

    return action;
});

export default messageSystemMiddleware;
