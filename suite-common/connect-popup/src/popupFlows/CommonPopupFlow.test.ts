import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { notificationsActions } from '@suite-common/toast-notifications';
import TrezorConnect, { type HostMethodKeys, type PermissionRequest } from '@trezor/connect';
import { connectPopupMethods } from '@trezor/connect-common/src/callableMethods';

import { CommonPopupFlow, type PopupFlowAnswer, type PopupFlowPayload } from './CommonPopupFlow';
import { createPopupFlow } from './createPopupFlow';
import { connectPopupActions } from '../connectPopupActions';
import { getPermissionDeferred } from '../connectPopupPromiseManager';
import { type AppRememberedPermission, type ConnectCallSource } from '../connectPopupTypes';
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

    it.each([
        'wipeDevice',
        'firmwareUpdate',
        'cancelCoinjoinAuthorization',
        'contactGetIdentity',
        'contactAuthorize',
    ] as const)('rejects %s without describing the call', async method => {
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
    });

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
