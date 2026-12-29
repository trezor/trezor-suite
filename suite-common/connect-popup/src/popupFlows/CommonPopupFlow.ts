import { type Dispatch } from '@reduxjs/toolkit';

import { selectDevices, selectSelectedDevice } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { notificationsActions } from '@suite-common/toast-notifications';
import TrezorConnect, {
    type CallMethodAnyResponse,
    type CallMethodParams,
    type CallMethodResponse,
    type CoreMethodKeys,
    type HostMethodKeys,
    type PermissionRequest,
} from '@trezor/connect';
import { type SerializedError, TypedError } from '@trezor/connect-common/src/constants/errors';
import { type Err, type Ok } from '@trezor/type-utils';
import { resolveAfter } from '@trezor/utils';

import { connectPopupActions } from '../connectPopupActions';
import { getPermissionDeferred } from '../connectPopupPromiseManager';
import {
    selectConnectAppPermissions,
    selectConnectPopupCall,
    selectConnectPopupCallDevice,
} from '../connectPopupReducer';
import {
    CALL_SOURCE_DEEPLINK,
    CALL_SOURCE_WALLETCONNECT,
    type ConnectCallSource,
    getCallSourceName,
} from '../connectPopupTypes';
import { type MethodInfo } from '../methodInfo';
import {
    canRememberPermissions,
    deriveCardanoEnabledNetworks,
    isSameConnectApp,
    mergePermissions,
    permissionsAreCovered,
    sanitizeRequestedPermissions,
} from '../permissions';
import {
    type RequestedDevice,
    canRequestedDeviceTurnUp,
    findRequestedDevices,
    getConnectDevice,
    parseRequestedDevice,
} from '../requestedDevice';

type DistributiveOmit<T, K extends keyof T> = T extends T ? Omit<T, K> : never;

export type PopupFlowPayload<M extends HostMethodKeys> = DistributiveOmit<
    CallMethodParams<M>,
    'method'
>;

export type PopupFlowParams<M extends HostMethodKeys> = {
    method: M;
    payload: PopupFlowPayload<M>;
    source: ConnectCallSource;
    /** Id of the popup call the flow runs for, see `requestPopupCall`. */
    callId?: string;
    /** Wallet the user has picked for the call when it is run again, see `bindDevice`. */
    deviceKey?: DeviceKey;
};

export type PopupFlowThunkApi = {
    dispatch: Dispatch;
    getState: () => any;
    /** Aborted when the caller cancels the call. */
    signal: AbortSignal;
};

export type PopupFlowResponse<M extends HostMethodKeys> =
    Ok<CallMethodResponse<M>> | Err<SerializedError>;

// Any Connect response, in the form the caller is answered with.
export type PopupFlowAnswer = Awaited<CallMethodAnyResponse>;

export type MaybePromise<T> = T | Promise<T>;

export const getPayloadOrThrow = <T>(response: Ok<T> | Err<SerializedError>) => {
    if (!response.success) throw response.error;

    return response.payload;
};

export type PopupFlow = {
    run(): Promise<PopupFlowAnswer>;
    cleanup(): void;
};

// The Connect calls of a flow run under the id of its popup call, so that the cancel of the popup
// call ends them and nothing else. An id picked by the caller is replaced: it must not name a call
// which is not its own. Only a deeplink payload, any JSON, may be something else than an object.
const withCallId = <Payload>(payload: Payload, callId: string | undefined): Payload =>
    callId && typeof payload === 'object' && payload !== null && !Array.isArray(payload)
        ? { ...payload, callId }
        : payload;

/**
 * A Connect call made through the popup. `run()` asks for permissions, waits for the device and
 * calls the method. The subclass of a method describes its call, and may adjust its steps by
 * overriding the hooks below.
 */
export abstract class CommonPopupFlow<M extends HostMethodKeys> implements PopupFlow {
    protected readonly method: M;
    protected readonly payload: PopupFlowPayload<M>;
    protected readonly source: ConnectCallSource;
    protected readonly callId: string | undefined;
    private readonly pickedDeviceKey: DeviceKey | undefined;
    protected readonly dispatch: Dispatch;
    protected readonly getState: () => any;
    protected readonly signal: AbortSignal;

    constructor(
        { method, payload, source, callId, deviceKey }: PopupFlowParams<M>,
        { dispatch, getState, signal }: PopupFlowThunkApi,
    ) {
        this.method = method;
        this.payload = withCallId(payload, callId);
        this.source = source;
        this.callId = callId;
        this.pickedDeviceKey = deviceKey;
        this.dispatch = dispatch;
        this.getState = getState;
        this.signal = signal;
    }

    /** Describes the call: its title and required permissions. */
    protected abstract getMethodInfo: () => MaybePromise<MethodInfo>;

    /** Rejects a call this host cannot fulfil, before the user is asked for permissions. */
    protected validate(): void {}

    /** Prepares the popup for the call and returns the payload the call is made with. */
    protected preCall(): MaybePromise<PopupFlowPayload<M>> {
        return this.payload;
    }

    /** The wallet the call is bound to, as Connect takes it. */
    protected getCallDevice() {
        const device = selectConnectPopupCallDevice(this.getState());
        if (!device) throw TypedError('Device_Disconnected');

        return getConnectDevice(device, parseRequestedDevice(this.payload));
    }

    protected getSelectedDevice() {
        const device = selectSelectedDevice(this.getState());
        if (!device) throw TypedError('Device_Disconnected');

        const { path, instance, state, useEmptyPassphrase } = device;

        return { path, instance, state, useEmptyPassphrase };
    }

    /**
     * Makes the call. Calls the Connect method on the wallet of the call by default, a flow not
     * backed by one makes the call itself.
     */
    protected async callMethod(payload: PopupFlowPayload<M>): Promise<PopupFlowAnswer> {
        // Read when the call is made: the path and the state of the wallet may have changed since
        // it was bound.
        const device = this.getCallDevice();

        this.dispatch(connectPopupActions.setCallDevicePath(device.path));

        const response = await TrezorConnect.call({
            ...payload,
            // A device named by the caller is the wallet the call is bound to.
            device,
            method: this.method,
        } as CallMethodParams<CoreMethodKeys>);
        response.id = undefined;

        return response;
    }

    /** Handles the response before it is returned. Resolves to true to keep the popup open. */
    protected postCall(_response: PopupFlowResponse<M>): MaybePromise<boolean> {
        return false;
    }

    /** To be called after every run, however it ended. */
    cleanup(): void {}

    /** Resolves to the successful response, a failure is thrown. */
    async run() {
        const methodInfo = await this.getMethodInfo();
        // A call cancelled before it reached the popup must not open it.
        this.throwIfCancelled();
        this.assertCallAllowed(methodInfo);
        const consentPermissions = this.initiateCall(methodInfo);

        this.validate();
        const requestedDevice = this.getRequestedDevice();
        this.bindDevice(requestedDevice);
        await this.requestPermissions(methodInfo.requiredPermissions);
        await this.enableNetworks(consentPermissions);
        if (requestedDevice) await this.waitForRequestedDevice(requestedDevice);
        await this.waitForDevice();

        const { response, isPostCallOngoing } = await this.process();

        if (!response.success) {
            throw response.error;
        }
        if (!isPostCallOngoing) {
            this.finishCall();
        }

        return response;
    }

    /** Prepares, makes and handles the call, also on behalf of a flow which delegates its call. */
    async process() {
        const payload = await this.preCall();
        // Connect can abort only a call it already has, so a cancel which came earlier ends the
        // call here, before the device is asked.
        this.throwIfCancelled();
        const response = await this.callMethod(payload);
        const isPostCallOngoing = await this.postCall(response as PopupFlowResponse<M>);

        return { response, isPostCallOngoing };
    }

    private throwIfCancelled() {
        if (this.signal.aborted) throw TypedError('Method_Cancel');
    }

    // Applies to every flow, however it describes its call.
    private assertCallAllowed({ requiredPermissions }: MethodInfo) {
        const hasPermission = (name: string) =>
            requiredPermissions.some(p => p.permission === name);
        if (
            hasPermission('management') ||
            hasPermission('internal') ||
            (hasPermission('push_tx') && this.source.type === CALL_SOURCE_DEEPLINK)
        ) {
            throw TypedError('Method_NotAllowed');
        }
    }

    // Returns the permissions the user is asked to consent to.
    private initiateCall({ info, requiredPermissions }: MethodInfo) {
        const { method, payload, source } = this;

        // Permissions the host/dapp declared up front (ConnectSettings.requestedPermissions),
        // sanitized against the same rules as the hard block in assertCallAllowed. Merged with this
        // call's own required permissions so the first consent covers the whole declared set at
        // once — a single "Remember" then silences every later in-scope call.
        const declaredPermissions = sanitizeRequestedPermissions(
            source.requestedPermissions,
            source.type === CALL_SOURCE_DEEPLINK,
        );
        const consentPermissions = mergePermissions(requiredPermissions, declaredPermissions);

        this.dispatch(
            connectPopupActions.initiateCall({
                method,
                methodInfo: {
                    methodTitle: info,
                    permissionTypes: consentPermissions,
                },
                payload,
                source,
                callId: this.callId,
            }),
        );

        return consentPermissions;
    }

    private async requestPermissions(callPermissions: PermissionRequest[]) {
        const { source } = this;

        // Check if permission remembered (permission, coin). Keyed on THIS call's required
        // permissions (not the declared superset) so a call is silent whenever its own needs are
        // already covered, even if the app declared more than it has been granted so far.
        const rememberedApps = selectConnectAppPermissions(this.getState());

        const isRemembered =
            canRememberPermissions(source) &&
            rememberedApps.some(
                app =>
                    isSameConnectApp(app, source) &&
                    permissionsAreCovered(callPermissions, app.allowedPermissions),
            );

        if (!isRemembered && source.type !== CALL_SOURCE_WALLETCONNECT) {
            // Create the deferred BEFORE dispatching requestPermissions.
            // Otherwise the modal can render and the user can click "confirm"
            // (dispatching approvePermissions) before the deferred exists,
            // causing the thunk to hang forever on a second, unresolved deferred.
            const permissionDeferred = getPermissionDeferred(true);
            this.dispatch(connectPopupActions.requestPermissions());
            await permissionDeferred.promise;
        }
    }

    // Project the granted per-coin permissions into @trezor/connect's enabledNetworks
    // capability (today: Cardano `derive_cardano`) before any device session is created.
    // Lives in the shared call flow — not a host-side middleware — so it runs on every
    // platform (desktop/web popup AND native deeplink) and for remembered apps too (which
    // skip the approve action a middleware would key off). updateConnectSettings returns
    // { success: false } rather than throwing on the thin transports; the result is ignored.
    private async enableNetworks(consentPermissions: PermissionRequest[]) {
        const enabledNetworks = deriveCardanoEnabledNetworks(consentPermissions);
        if (enabledNetworks.length) {
            await TrezorConnect.updateConnectSettings({ enabledNetworks });
        }
    }

    // Polls while a device may still be connecting. Resolves to undefined when nothing was found.
    private async waitFor<T>(find: () => T | undefined) {
        // more time needed on mobile deeplink, less on desktop
        // todo: be smarter about the timeout based on actual connection events
        const maxAttempts = this.source.type === CALL_SOURCE_DEEPLINK ? 10 : 5;

        for (let attempt = 0; ; attempt++) {
            // A cancelled call must not bind the call which has replaced it.
            this.throwIfCancelled();
            const found = find();
            if (found || attempt === maxAttempts) return found;

            await resolveAfter(1000);
        }
    }

    private getRequestedDevice() {
        const requestedDevice = parseRequestedDevice(this.payload);
        if (requestedDevice === null) {
            throw TypedError('Method_InvalidParameter', 'Parameter "device" is invalid');
        }

        return requestedDevice;
    }

    // A caller who names only the device, e.g. by its path, leaves the choice of its wallet to the
    // user, so the wallet selected in Suite wins when it is among the matches.
    private findRequestedDevices(requestedDevice: RequestedDevice) {
        const devices = findRequestedDevices(selectDevices(this.getState()), requestedDevice);
        const selectedKey = selectSelectedDevice(this.getState())?.key;
        const selectedMatch = devices.find(({ key }) => key === selectedKey);

        return selectedMatch ? [selectedMatch] : devices;
    }

    // Binds the call before the user is asked for consent, so that the permission screen names its
    // wallet: the one the caller has named, when Suite has it, or else the one the user has picked
    // for the call. Otherwise it is bound later, see `waitForRequestedDevice` and `waitForDevice`.
    // Once bound, the call never follows the wallet selected in Suite.
    private bindDevice(requestedDevice: RequestedDevice | undefined) {
        if (!requestedDevice && !this.pickedDeviceKey) return;

        const devices = selectDevices(this.getState());
        if (requestedDevice) {
            const [device, ...otherDevices] = this.findRequestedDevices(requestedDevice);
            if (device && !otherDevices.length)
                this.dispatch(connectPopupActions.setCallDeviceKey(device.key));

            return;
        }

        const pickedDevice = devices.find(({ key }) => key === this.pickedDeviceKey);
        // The wallet the user has picked is gone, so they pick again instead of the call running on
        // whichever wallet is selected now.
        if (!pickedDevice) throw TypedError('Device_Disconnected');
        this.dispatch(connectPopupActions.setCallDeviceKey(pickedDevice.key));
    }

    // Runs only once the user has consented: until then, the caller must not learn whether Suite
    // has the wallet it named.
    private async waitForRequestedDevice(requestedDevice: RequestedDevice) {
        // Keeps the wallet bound before consent while it is still there. A device Suite does not
        // remember gets another key when it reconnects, and the wallet is then looked up again.
        if (selectConnectPopupCallDevice(this.getState())) return;

        const [device, ...otherDevices] =
            (await this.waitFor(() => {
                const devices = this.findRequestedDevices(requestedDevice);

                return devices.length ? devices : undefined;
            })) ?? [];
        if (device && otherDevices.length) {
            throw TypedError(
                'Method_InvalidParameter',
                'Parameter "device" matches several wallets in Trezor Suite',
            );
        }
        if (device) {
            this.dispatch(connectPopupActions.setCallDeviceKey(device.key));

            return;
        }
        // The user connects or unlocks the device and continues, and the wallet is looked up again.
        if (canRequestedDeviceTurnUp(selectDevices(this.getState()), requestedDevice)) {
            throw TypedError('Device_Disconnected');
        }
        throw TypedError(
            'Method_InvalidParameter',
            'Parameter "device" does not match any wallet in Trezor Suite',
        );
    }

    private async waitForDevice() {
        // Read once: the call is bound by now or gets bound below.
        const isBound = !!selectConnectPopupCall(this.getState())?.deviceKey;
        const device = await this.waitFor(() => {
            const callDevice = isBound
                ? selectConnectPopupCallDevice(this.getState())
                : selectSelectedDevice(this.getState());

            return callDevice?.connected ? callDevice : undefined;
        });
        if (!device) throw TypedError('Device_Disconnected');

        // The wallet the popup has shown so far.
        if (!isBound) this.dispatch(connectPopupActions.setCallDeviceKey(device.key));
    }

    private finishCall() {
        this.dispatch(connectPopupActions.finishCall());
        this.dispatch(
            notificationsActions.addToast({
                type: 'connect-popup-success',
                appName: getCallSourceName(this.source),
            }),
        );
    }
}
