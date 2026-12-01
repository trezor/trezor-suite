import { isAnyOf } from '@reduxjs/toolkit';

import { analyticsActions } from '@suite-common/analytics-redux';
import { deviceActions } from '@suite-common/device';
import { discreetModeActions } from '@suite-common/discreet-mode';
import { type TrezorDevice } from '@suite-common/suite-types';
import {
    accountsActions,
    blockchainActions,
    changeNetworks,
    setBaseCurrency,
} from '@suite-common/wallet-core';
import { getAccountIdentifier } from '@suite-common/wallet-utils';
import { TRANSPORT, isTransportEventOfType } from '@trezor/connect';
import { createMiddleware } from '@trezor/redux-utils';
import { type DeepPartial } from '@trezor/type-utils';

import { addLog } from './logsSlice';
import { redactAccountSecrets, redactDeviceSecrets } from './utils';

const getLoggedDevice = (device: DeepPartial<TrezorDevice>) => ({
    ...redactDeviceSecrets(device),
    firmwareReleaseConfigInfo: undefined,
    unavailableCapabilities: undefined,
});

export const logsMiddleware = createMiddleware((action, { next, dispatch }) => {
    if (changeNetworks.match(action)) {
        dispatch(
            addLog({
                action,
                type: action.type,
            }),
        );
    }

    if (deviceActions.addButtonRequest.match(action)) {
        if (action.payload.buttonRequest) {
            dispatch(
                addLog({
                    type: action.type,
                    payload: {
                        code: action.payload.buttonRequest.code,
                    },
                }),
            );
        }
    }

    if (
        isAnyOf(
            setBaseCurrency,
            analyticsActions.enableAnalytics,
            analyticsActions.disableAnalytics,
        )(action) ||
        discreetModeActions.setDiscreetMode.match(action)
    ) {
        dispatch(addLog({ type: action.type, payload: { ...action, type: undefined } }));
    }

    if (isAnyOf(deviceActions.updateSelectedDevice, deviceActions.deviceDisconnect)(action)) {
        dispatch(addLog({ type: action.type, payload: getLoggedDevice(action.payload) }));
    }

    if (isAnyOf(deviceActions.setRememberDevice, deviceActions.connectDevice)(action)) {
        dispatch(
            addLog({
                type: action.type,
                payload: { ...action.payload, device: getLoggedDevice(action.payload.device) },
            }),
        );
    }

    if (isAnyOf(accountsActions.createAccount, accountsActions.updateAccount)(action)) {
        dispatch(
            addLog({
                type: action.type,
                payload: {
                    ...action.payload,
                    account: redactAccountSecrets(action.payload.account),
                },
            }),
        );
    }

    if (isTransportEventOfType(action, TRANSPORT.START)) {
        dispatch(
            addLog({
                type: action.type,
                payload: {
                    type: action.payload.type,
                    version: action.payload.version,
                },
            }),
        );
    }
    if (isTransportEventOfType(action, TRANSPORT.ERROR)) {
        dispatch(addLog({ type: action.type, payload: { error: action.payload.error } }));
    }

    if (isAnyOf(accountsActions.updateSelectedAccount)(action)) {
        if (action.payload.account) {
            dispatch(
                addLog({
                    type: action.type,
                    payload: {
                        account: {
                            ...getAccountIdentifier(action.payload.account),
                            index: action.payload.account.index,
                            path: action.payload.account.path,
                        },
                    },
                }),
            );
        } else {
            dispatch(
                addLog({
                    type: action.type,
                    payload: { ...action, type: undefined },
                }),
            );
        }
    }

    if (blockchainActions.setBackend.match(action)) {
        dispatch(addLog({ type: action.type, payload: { ...action.payload, urls: undefined } }));
    }

    return next(action);
});
