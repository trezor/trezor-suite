import { combineReducers, createAction, createReducer } from '@reduxjs/toolkit';

import {
    type DeviceReducerState,
    type DeviceRootState,
    deviceInitialState,
} from '@suite-common/device';
import { type TrezorDevice, asDeviceKey } from '@suite-common/suite-types';
import { mockDeviceFeatures, mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { notificationsActions } from '@suite-common/toast-notifications';
import TrezorConnect, { type HostMethodKeys, type PermissionRequest } from '@trezor/connect';
import { connectPopupMethods } from '@trezor/connect-common/src/callableMethods';
import { mockActionType } from '@trezor/redux-utils/mocks';

import {
    CommonPopupFlow,
    type PopupFlowAnswer,
    type PopupFlowParams,
    type PopupFlowPayload,
} from './CommonPopupFlow';
import { createPopupFlow } from './createPopupFlow';
import { connectPopupActions } from '../connectPopupActions';
import { getPermissionDeferred } from '../connectPopupPromiseManager';
import {
    type ConnectPopupStateRootState,
    prepareConnectPopupReducer,
    selectConnectPopupCall,
    selectConnectPopupDisplayDevice,
} from '../connectPopupReducer';
import {
    type AppRememberedPermission,
    CALL_SOURCE_DESKTOP_WS,
    type ConnectCallSource,
} from '../connectPopupTypes';
import { type MethodInfo } from '../methodInfo';

jest.mock('@trezor/connect', () => ({
    ...jest.requireActual('@trezor/connect'),
    __esModule: true,
    default: { call: jest.fn(), updateConnectSettings: jest.fn() },
}));

const answer: PopupFlowAnswer = { success: true, payload: [] };

// A flow not backed by a Connect method, which describes and makes the call itself.
class PopupOnlyFlow extends CommonPopupFlow<'selectAccount'> {
    readonly callMethod = jest.fn(() => Promise.resolve(answer));

    constructor(
        private readonly requiredPermissions: PermissionRequest[],
        appName = 'dapp',
        // Cancels the call while it is prepared, before the device is asked.
        private readonly abortController = new AbortController(),
        source?: ConnectCallSource,
        permissions: AppRememberedPermission[] = [],
    ) {
        super(
            {
                method: 'selectAccount',
                payload: { coin: 'btc' },
                source: source ?? {
                    type: 'walletconnect',
                    origin: 'https://dapp.example',
                    manifest: { appName },
                },
            },
            {
                dispatch: jest.fn(),
                getState: () => ({
                    connectPopup: { permissions },
                    device: { selectedDevice: mockSuiteDevice({ connected: true }) },
                }),
                signal: abortController.signal,
            },
        );
    }

    cancelInPreCall = false;

    protected preCall() {
        if (this.cancelInPreCall) this.abortController.abort();

        return this.payload;
    }

    protected getMethodInfo = (): MethodInfo => ({
        info: 'Select account',
        requiredPermissions: this.requiredPermissions,
    });
}

describe('CommonPopupFlow', () => {
    it('runs a flow not backed by a Connect method without calling Connect', async () => {
        const flow = new PopupOnlyFlow([{ permission: 'read_xpub' }]);

        await expect(flow.run()).resolves.toBe(answer);
        expect(TrezorConnect.call).not.toHaveBeenCalled();
        expect(flow['dispatch']).toHaveBeenCalledWith(connectPopupActions.finishCall());
    });

    // A desktop caller whose Origin is `file://` is processed; a grant for the same origin and
    // process must not match it, so the consent is requested on every call.
    it('asks a caller with an unestablished origin instead of matching its grant', async () => {
        const grant: AppRememberedPermission = {
            type: 'desktop-ws',
            origin: 'file://',
            process: { name: 'App', fullPath: '/usr/bin/app', warning: false },
            manifest: { appName: 'App' },
            allowedPermissions: [{ permission: 'read_xpub' }],
        };
        const flow = new PopupOnlyFlow(
            [{ permission: 'read_xpub' }],
            'App',
            new AbortController(),
            grant,
            [grant],
        );
        (flow['dispatch'] as jest.Mock).mockImplementation((action: { type: string }) => {
            if (action.type === connectPopupActions.requestPermissions.type) {
                getPermissionDeferred()?.resolve();
            }
        });

        await expect(flow.run()).resolves.toBe(answer);
        expect(flow['dispatch']).toHaveBeenCalledWith(connectPopupActions.requestPermissions());
    });

    it('names the origin in the success toast of a caller without a name', async () => {
        const flow = new PopupOnlyFlow([{ permission: 'read_xpub' }], '');

        await flow.run();

        expect(flow['dispatch']).toHaveBeenCalledWith(
            expect.objectContaining({
                type: notificationsActions.addToast.type,
                payload: expect.objectContaining({
                    type: 'connect-popup-success',
                    appName: 'https://dapp.example',
                }),
            }),
        );
    });

    it('rejects a call requiring a forbidden permission however the flow describes it', async () => {
        const flow = new PopupOnlyFlow([{ permission: 'management' }]);

        await expect(flow.run()).rejects.toMatchObject({ code: 'Method_NotAllowed' });
    });

    it('does not make a call which was cancelled while it was prepared', async () => {
        const flow = new PopupOnlyFlow([{ permission: 'read_xpub' }]);
        flow.cancelInPreCall = true;

        await expect(flow.run()).rejects.toMatchObject({ code: 'Method_Cancel' });
        expect(flow.callMethod).not.toHaveBeenCalled();
    });

    it('does not open the popup for a call which was cancelled before', async () => {
        const abortController = new AbortController();
        abortController.abort();
        const flow = new PopupOnlyFlow([{ permission: 'read_xpub' }], 'dapp', abortController);

        await expect(flow.run()).rejects.toMatchObject({ code: 'Method_Cancel' });
        expect(flow['dispatch']).not.toHaveBeenCalled();
    });

    it.each(['wipeDevice', 'firmwareUpdate', 'cancelCoinjoinAuthorization'] as const)(
        'rejects %s without describing the call',
        async method => {
            const flow = createPopupFlow(
                {
                    // Host apps can send any method name.
                    method: method as HostMethodKeys,
                    payload: {},
                    source: {
                        type: 'walletconnect',
                        origin: 'https://dapp.example',
                        manifest: { appName: 'dapp' },
                    },
                },
                { dispatch: jest.fn(), getState: jest.fn(), signal: new AbortController().signal },
            );

            await expect(flow.run()).rejects.toMatchObject({ code: 'Method_NotAllowed' });
            expect(TrezorConnect.call).not.toHaveBeenCalled();
        },
    );

    // Connect core does not serve them.
    it.each(connectPopupMethods)('makes the call of %s by itself', method => {
        const flow = createPopupFlow(
            {
                method,
                payload: {} as PopupFlowPayload<typeof method>,
                source: {
                    type: 'walletconnect',
                    origin: 'https://dapp.example',
                    manifest: { appName: 'dapp' },
                },
            },
            { dispatch: jest.fn(), getState: jest.fn(), signal: new AbortController().signal },
        ) as CommonPopupFlow<HostMethodKeys>;

        expect(flow['callMethod']).not.toBe(CommonPopupFlow.prototype['callMethod']);
    });
});

describe('the wallet of a CommonPopupFlow call', () => {
    const mockWallet = (key: string, device: Parameters<typeof mockSuiteDevice>[0]) =>
        mockSuiteDevice({ key: asDeviceKey(key), connected: true, ...device });

    const standard = mockWallet('standard', {
        id: 'device-a',
        path: '1',
        instance: 1,
        state: { staticSessionId: 'standard@device-a:1' },
        useEmptyPassphrase: true,
    });
    const passphrase = mockWallet('passphrase', {
        id: 'device-a',
        path: '1',
        instance: 2,
        state: { staticSessionId: 'passphrase@device-a:2' },
        useEmptyPassphrase: false,
    });
    const unauthorizedParams = {
        id: 'device-b',
        path: '2',
        features: mockDeviceFeatures({ passphrase_protection: true }),
    };
    const unauthorized = mockWallet('unauthorized', unauthorizedParams);
    const authorizedAsOther = mockWallet('unauthorized', {
        ...unauthorizedParams,
        state: { staticSessionId: 'other@device-b:0' },
    });

    const toConnectDevice = ({ path, instance, state, useEmptyPassphrase }: TrezorDevice) => ({
        path,
        instance,
        state,
        useEmptyPassphrase,
    });

    const setDevices = createAction<Partial<DeviceReducerState>>('test/setDevices');

    type RunFlowParams = Pick<PopupFlowParams<'signMessage'>, 'deviceKey'> & {
        devices: TrezorDevice[];
        selectedDevice: TrezorDevice;
        /** The `device` param of the caller. */
        device?: object;
        /** Runs after the call is bound, before Connect is called. */
        onPreCall?: () => void;
    };

    // The flow on a real store, up to the permission screen.
    const runFlow = ({ devices, selectedDevice, device, deviceKey, onPreCall }: RunFlowParams) => {
        const { store } = createTestCompositionRoot<
            void,
            ConnectPopupStateRootState & DeviceRootState
        >({
            reducer: combineReducers({
                connectPopup: prepareConnectPopupReducer({
                    actionTypes: { storageLoad: mockActionType('storageLoad') },
                }),
                device: createReducer<DeviceReducerState>(
                    { ...deviceInitialState, devices, selectedDevice },
                    builder =>
                        builder.addCase(setDevices, (state, { payload }) => ({
                            ...state,
                            ...payload,
                        })),
                ),
            }),
        }).services;

        class SignMessageFlow extends CommonPopupFlow<'signMessage'> {
            protected getMethodInfo = (): MethodInfo => ({
                info: 'Sign message',
                requiredPermissions: [{ permission: 'sign' }],
            });

            protected preCall() {
                onPreCall?.();

                return this.payload;
            }
        }

        const payload = { path: "m/84'/0'/0'/0/0", message: 'message', device };
        const response = new SignMessageFlow(
            {
                method: 'signMessage',
                // The device param comes from the caller unchecked.
                payload: payload as PopupFlowPayload<'signMessage'>,
                source: {
                    type: CALL_SOURCE_DESKTOP_WS,
                    origin: 'ws://app',
                    process: { name: 'app', fullPath: '/usr/bin/app', warning: false },
                    manifest: { appName: 'app' },
                },
                deviceKey,
            },
            {
                dispatch: store.dispatch,
                getState: store.getState,
                signal: new AbortController().signal,
            },
        ).run();
        // A failure is asserted by the test, also when it comes before the test awaits it.
        response.catch(() => {});

        return {
            store,
            response,
            getDisplayDevice: () => selectConnectPopupDisplayDevice(store.getState()),
            getCallState: () => selectConnectPopupCall(store.getState())?.state,
            approve: () => store.dispatch(connectPopupActions.approvePermissions()),
        };
    };

    const flush = () => jest.advanceTimersByTimeAsync(0);
    // Longer than a flow waits for a device to connect.
    const waitForDeviceTimeout = () => jest.advanceTimersByTimeAsync(10_000);

    beforeEach(() => {
        jest.useFakeTimers();
        jest.mocked(TrezorConnect.call)
            .mockReset()
            .mockResolvedValue({ success: true, payload: {} } as never);
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('is the one the caller names, on the permission screen and in the Connect call', async () => {
        const { response, approve, getDisplayDevice } = runFlow({
            devices: [standard, passphrase],
            selectedDevice: standard,
            device: {
                state: passphrase.state,
                path: 'path of an earlier connection',
                instance: 7,
            },
        });
        await flush();
        expect(getDisplayDevice()).toEqual(passphrase);

        approve();
        await response;

        expect(TrezorConnect.call).toHaveBeenCalledTimes(1);
        expect(TrezorConnect.call).toHaveBeenCalledWith(
            expect.objectContaining({ device: toConnectDevice(passphrase) }),
        );
    });

    it('is the selected one when the caller names none, whatever gets selected later', async () => {
        const { store, response, approve } = runFlow({
            devices: [standard, passphrase],
            selectedDevice: standard,
            onPreCall: () => store.dispatch(setDevices({ selectedDevice: passphrase })),
        });
        await flush();
        approve();
        await response;

        expect(TrezorConnect.call).toHaveBeenCalledWith(
            expect.objectContaining({ device: toConnectDevice(standard) }),
        );
    });

    it('is the one the user has picked for a repeated call, not the selected one', async () => {
        const { response, approve } = runFlow({
            devices: [standard, passphrase],
            selectedDevice: standard,
            deviceKey: passphrase.key,
        });
        await flush();
        approve();
        await response;

        expect(TrezorConnect.call).toHaveBeenCalledWith(
            expect.objectContaining({ device: toConnectDevice(passphrase) }),
        );
    });

    it('is verified by Connect when Suite has not authorized the device yet', async () => {
        const staticSessionId = 'named@device-b:0';
        const { response, approve } = runFlow({
            devices: [standard, unauthorized],
            selectedDevice: standard,
            device: { state: { staticSessionId } },
        });
        await flush();
        approve();
        await response;

        expect(TrezorConnect.call).toHaveBeenCalledWith(
            expect.objectContaining({
                device: expect.objectContaining({ path: '2', state: { staticSessionId } }),
            }),
        );
    });

    it.each<[string, object, TrezorDevice[]]>([
        [
            'a wallet Suite does not have',
            { state: { staticSessionId: 'other@device-a:3' } },
            [standard],
        ],
        ['several wallets', { path: '1' }, [standard, passphrase]],
    ])('fails a call naming %s only after the consent', async (_, device, devices) => {
        const { response, approve, getCallState, getDisplayDevice } = runFlow({
            devices,
            selectedDevice: standard,
            device,
        });
        await waitForDeviceTimeout();
        // Neither the caller nor the user is told before the user consents.
        expect(getCallState()).toBe('permission-request');
        expect(getDisplayDevice()).toBeUndefined();

        approve();
        await waitForDeviceTimeout();

        await expect(response).rejects.toMatchObject({ code: 'Method_InvalidParameter' });
        expect(TrezorConnect.call).not.toHaveBeenCalled();
    });

    it('fails a call whose device Suite has meanwhile authorized as another wallet', async () => {
        const { store, response, approve } = runFlow({
            devices: [unauthorized],
            selectedDevice: unauthorized,
            device: { state: { staticSessionId: 'named@device-b:0' } },
            onPreCall: () => store.dispatch(setDevices({ devices: [authorizedAsOther] })),
        });
        await flush();
        approve();

        await expect(response).rejects.toMatchObject({ code: 'Device_Disconnected' });
        expect(TrezorConnect.call).not.toHaveBeenCalled();
    });
});
