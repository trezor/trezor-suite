import { combineReducers, configureStore } from '@reduxjs/toolkit';

import { deviceActions, deviceInitialState } from '@suite-common/device';
import { firmwareActions, prepareFirmwareReducer } from '@suite-common/firmware';
import { mockNetworksState } from '@suite-common/networks/mocks';
import {
    persistentDeviceDataActions,
    preparePersistentDeviceDataReducer,
    selectIsDeviceVisualCheckRequired,
} from '@suite-common/persistent-device-data';
import { mockSuiteSync } from '@suite-common/suite-sync/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import {
    initialWalletSettingsState,
    startOrRestartDiscoveryThunk,
} from '@suite-common/wallet-core';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { createAndBackupWalletThunk, prepareDeviceMiddleware } from '@suite-native/device';
import { nativeFirmwareActions, nativeFirmwareReducer } from '@suite-native/firmware';
import { appSettingsInitialState } from '@suite-native/settings';
import { createStaticReducer } from '@suite-native/test-utils-store';
import { UI_REQUESTS } from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';

import { prepareDiscoveryMiddleware } from './discoveryMiddleware';

jest.mock('@suite-native/device', () => ({
    ...jest.requireActual('@suite-native/device'),
    selectCompromisedDeviceFailedCheck: () => null,
    selectIsFirmwareUpdateRequiredInApp: () => false,
}));

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    startOrRestartDiscoveryThunk: jest.fn(() => ({ type: 'discovery-started' })),
}));

const setRunning = nativeFirmwareActions.setIsFirmwareInstallationRunning;

const setup = ({ device = mockSuiteDevice({ connected: true }), knownDevice = true } = {}) => {
    const services = { analytics: mockNativeAnalytics(), suiteSync: mockSuiteSync() };
    const enabledNetworks = [asNetworkSymbol('btc')];
    const { dispatch, getState } = configureStore({
        reducer: combineReducers({
            device: createStaticReducer({
                ...deviceInitialState,
                devices: [device],
                selectedDevice: device,
            }),
            firmware: prepareFirmwareReducer({
                actionTypes: { storageLoad: mockActionType('storageLoad') },
            }),
            nativeFirmware: nativeFirmwareReducer,
            persistentDeviceData: preparePersistentDeviceDataReducer({
                actionTypes: { storageLoad: mockActionType('storageLoad') },
                reducers: { storageLoadPersistentDeviceData: mockReducer() },
            }),
            appSettings: createStaticReducer(appSettingsInitialState),
            networks: createStaticReducer(mockNetworksState(enabledNetworks)),
            wallet: createStaticReducer({
                settings: { ...initialWalletSettingsState, enabledNetworks },
                accounts: [],
                discovery: {},
            }),
        }),
        middleware: getDefaultMiddleware =>
            getDefaultMiddleware().concat(
                prepareDeviceMiddleware(() => ({ services })),
                prepareDiscoveryMiddleware(() => ({})),
            ),
    });

    dispatch(setRunning(true));
    dispatch(firmwareActions.setStatus('started'));
    dispatch(deviceActions.deviceChanged(device));
    if (knownDevice) {
        dispatch(persistentDeviceDataActions.setDeviceVisualCheckSuccess({ deviceId: device.id }));
    }

    return { dispatch, getState, device };
};

describe('discovery during firmware installation', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('records the manual check on success and discovers once when the flow ends', () => {
        const { dispatch, getState, device } = setup({ knownDevice: false });
        dispatch(deviceActions.selectDevice(device, { isNewlyConnected: true }));
        dispatch({
            type: UI_REQUESTS.REQUEST_CONFIRMATION,
            payload: { view: 'thp-pairing-start' },
        });
        expect(selectIsDeviceVisualCheckRequired(getState(), device)).toBe(true);
        dispatch(firmwareActions.setStatus('done'));
        expect(selectIsDeviceVisualCheckRequired(getState(), device)).toBe(false);
        expect(startOrRestartDiscoveryThunk).not.toHaveBeenCalled();

        dispatch(setRunning(false));
        dispatch(firmwareActions.resetReducer());
        dispatch(setRunning(false));
        expect(startOrRestartDiscoveryThunk).toHaveBeenCalledTimes(1);
    });

    it.each(['done', 'error'] as const)(
        'waits for Connect after closing THP confirmation (%s)',
        status => {
            const { dispatch } = setup();
            dispatch({
                type: UI_REQUESTS.REQUEST_CONFIRMATION,
                payload: { view: 'thp-pairing-start' },
            });
            dispatch(setRunning(false));
            expect(startOrRestartDiscoveryThunk).not.toHaveBeenCalled();

            dispatch(firmwareActions.setStatus(status));
            expect(startOrRestartDiscoveryThunk).toHaveBeenCalledTimes(1);
        },
    );

    it.each([true, false])('resumes on exit from an error with reset first = %s', resetFirst => {
        const { dispatch } = setup();
        dispatch(firmwareActions.setStatus('error'));
        if (resetFirst) dispatch(firmwareActions.resetReducer());
        expect(startOrRestartDiscoveryThunk).not.toHaveBeenCalled();

        dispatch(setRunning(false));
        if (!resetFirst) dispatch(firmwareActions.resetReducer());
        expect(startOrRestartDiscoveryThunk).toHaveBeenCalledWith({ trigger: 'device-connect' });
        expect(startOrRestartDiscoveryThunk).toHaveBeenCalledTimes(1);
    });

    it('reports the missing network when a known wallet needs additional discovery', () => {
        const device = mockSuiteDevice({
            connected: true,
            discovered: true,
            state: { staticSessionId: 'standard@device-id:1' },
        });
        const { dispatch } = setup({ device });
        dispatch(firmwareActions.setStatus('error'));
        dispatch(setRunning(false));
        expect(startOrRestartDiscoveryThunk).toHaveBeenCalledWith({ trigger: 'coin-toggle' });
    });

    it('does not start discovery between attempts, even while the status is reset', () => {
        const { dispatch, device } = setup();
        dispatch(firmwareActions.setStatus('error'));
        dispatch(deviceActions.selectDevice(device, { isNewlyConnected: true }));
        dispatch(firmwareActions.resetReducer());
        dispatch(deviceActions.selectDevice(device, { isNewlyConnected: true }));
        dispatch(firmwareActions.setStatus('started'));
        expect(startOrRestartDiscoveryThunk).not.toHaveBeenCalled();
    });

    it('allows later onboarding triggers after exiting without resetting the firmware status', () => {
        const { dispatch } = setup();
        dispatch(firmwareActions.setStatus('error'));
        dispatch(setRunning(false));
        dispatch({ type: createAndBackupWalletThunk.fulfilled.type });
        expect(startOrRestartDiscoveryThunk).toHaveBeenLastCalledWith({ trigger: 'onboarding' });
    });

    it.each([
        { connected: true, mode: 'bootloader' },
        { connected: false, mode: 'normal' },
    ] as const)('does not start discovery on exit for %o', device => {
        const { dispatch } = setup({ device: mockSuiteDevice(device) });
        dispatch(firmwareActions.setStatus('error'));
        dispatch(setRunning(false));
        dispatch(firmwareActions.resetReducer());
        expect(startOrRestartDiscoveryThunk).not.toHaveBeenCalled();
    });
});
