/* eslint-disable @typescript-eslint/no-use-before-define */
import EventEmitter from 'events';

import {
    CORE_CALL,
    CORE_CALL_CANCEL,
    CORE_EVENT,
    DEVICE,
    RESPONSE_EVENT,
    SET_ENABLED_NETWORKS,
    UI_EVENT,
    UI_EVENTS,
    UI_REQUEST,
    UI_REQUESTS,
    UI_RESPONSE,
    createDeviceMessage,
    createResponseMessage,
    createTransportMessage,
    createUiEventMessage,
    createUiRequestMessage,
} from '@trezor/connect-common';
import type {
    ConnectSettings,
    CoreCallMessage,
    CoreEventMessage,
    CoreRequestMessage,
    DeviceIdentity,
} from '@trezor/connect-common';
import { ERRORS } from '@trezor/connect-common/src/constants';
import type { TrezorError } from '@trezor/connect-common/src/constants/errors';
import { parseLocalFirmwares } from '@trezor/connect-common/src/data/connectSettings';
import type { WardProvider } from '@trezor/connect-common/src/types/ward';
import { setLogWriter } from '@trezor/connect-common/src/utils/debug';
import {
    type CreateLogger,
    type LogWriter,
    type Logger,
    noopCreateLogger,
    noopLogger,
} from '@trezor/logger';
import { TRANSPORT, TRANSPORT_ERROR } from '@trezor/transport-common';
import { createLazy, throwError } from '@trezor/utils';

import type { AbstractMethod } from './AbstractMethod';
import { getMethod } from './method';
import { onCallFirmwareUpdate } from './onCallFirmwareUpdate';
import * as enabledNetworksStore from '../data/enabledNetworksStore';
import { getLocalFirmwareConfig, getRemoteFirmwareConfig } from '../data/firmwareInfo';
import * as firmwareReleaseStore from '../data/firmwareReleaseStore';
import * as localFirmwareStore from '../data/localFirmwareStore';
import { loadProtobufModules } from '../data/protobufLoader';
import * as settingsStore from '../data/settingsStore';
import type { Device, DeviceEvents } from '../device/Device';
import type { IDeviceList } from '../device/DeviceList';
import { DeviceList, assertDeviceListConnected } from '../device/DeviceList';
import { validateState } from '../device/workflow/validateState';
import { createUiPromiseManager } from '../utils/uiPromiseManager';
import { createWardProviderStub } from '../ward/wardProviderStub';

type CoreContext = ReturnType<Core['getCoreContext']>;

const createSendCoreMessageWithCallId =
    (sendCoreMessage: CoreContext['sendCoreMessage'], callId?: string) =>
    (message: CoreEventMessage) => {
        const isUiRequestMessage =
            (message.event === UI_EVENT || message.event === UI_REQUEST) &&
            message.type.startsWith('ui-');
        const hasCallId = 'callId' in message && Boolean(message.callId);

        if (callId && isUiRequestMessage && !hasCallId) {
            sendCoreMessage({ ...message, callId } as CoreEventMessage);

            return;
        }

        sendCoreMessage(message);
    };

/**
 * Find device by device path. Returned device may be unacquired.
 * @param {AbstractMethod} method
 * @returns {Promise<Device>}
 * @memberof Core
 */
const selectDevice = ({ deviceList }: CoreContext, methodCallDevice?: DeviceIdentity) => {
    assertDeviceListConnected(deviceList);

    let device: Device | undefined;

    if (methodCallDevice?.state?.staticSessionId) {
        device = deviceList.getDeviceByStaticState(methodCallDevice.state.staticSessionId);
    }
    if (!device && methodCallDevice?.path) {
        device = deviceList.getDeviceByPath(methodCallDevice.path);
    }
    if (!device) {
        device = deviceList.getOnlyDevice();
    }
    if (!device) {
        throw ERRORS.TypedError('Device_NotFound');
    }

    return device;
};

// Selects the device of a call and announces that the call takes it. When it can't select a
// device, answers the call with the error.
const takeDevice = (context: CoreContext, responseID: string, identity?: DeviceIdentity) => {
    try {
        const device = selectDevice(context, identity);
        context.sendCoreMessage(createDeviceMessage(DEVICE.CALL_START, device.toMessageObject()));

        return device;
    } catch (error) {
        // TODO: this should not be returned here before user agrees on "read" perms...
        context.sendCoreMessage(createResponseMessage(responseID, false, { error }));
        throw error;
    }
};

const getDeviceIdentity = (device: Device) => ({
    path: device.getUniquePath(),
    state: device.getState(),
    instance: device.getInstance(),
});

/**
 * This function will run inside Device.run() after device will be acquired and initialized
 */
const inner = async (context: CoreContext, method: AbstractMethod<any>, device: Device) => {
    const { uiPromises, sendCoreMessage } = context;

    const firmwareException = method.checkFirmwareRange();
    if (firmwareException) {
        // return error if not using popup
        return Promise.reject(ERRORS.TypedError('Device_FwException', firmwareException));
    }

    // check if device is in unexpected mode [bootloader, not-initialized, required firmware]
    const unexpectedMode = device.hasUnexpectedMode(method.allowDeviceMode);
    if (unexpectedMode) {
        // throw error if not using popup
        return Promise.reject(ERRORS.TypedError('Device_ModeException', unexpectedMode));
    }

    method.checkDeviceCapability();

    const deviceNeedsBackup = device.features.backup_availability === 'Required';
    if (deviceNeedsBackup && method.confirmMissingBackup) {
        // initialize user response promise
        const uiPromise = uiPromises.create(UI_RESPONSE.RECEIVE_CONFIRMATION, device);

        // request confirmation view
        sendCoreMessage(
            createUiRequestMessage(
                UI_REQUESTS.REQUEST_CONFIRMATION,
                { view: 'no-backup' },
                { requestId: uiPromise.requestId },
            ),
        );

        // wait for user action
        const permitted = await uiPromise.promise.then(({ payload }) => payload);

        if (!permitted) {
            // interrupt process and go to "final" block
            return Promise.reject(ERRORS.TypedError('Method_PermissionsNotGranted'));
        }
    }

    // Make sure that device will display pin/passphrase
    if (method.useDeviceState) {
        await validateState({
            device,
            method,
            signal: context.signal,
            sendCoreMessage,
        });
    }

    // run method
    try {
        const response = await method.run({ sendCoreMessage, createUiPromise: uiPromises.create });

        return createResponseMessage(method.responseID, true, response, getDeviceIdentity(device));
    } catch (error) {
        return Promise.reject(error);
    }
};

/**
 * Processing incoming message.
 * This method is async that's why it returns Promise but the real response is passed by sendCoreMessage(ResponseMessage)
 * @param {CoreMessage} message
 * @returns {Promise<void>}
 * @memberof Core
 */
const onCall = async (context: CoreContext, message: CoreCallMessage) => {
    if (!message.id || !message.payload || message.type !== CORE_CALL) {
        throw ERRORS.TypedError(
            'Method_InvalidParameter',
            'onCall: message.id or message.payload is missing',
        );
    }

    const { uiPromises, callMethods, sendCoreMessage, logger } = context;
    const responseID = message.id;

    // find method and parse incoming params
    let method: AbstractMethod<any>;
    try {
        logger.debug('loading method...');
        method = await getMethod(message);
        logger.debug('method selected', method.name);

        callMethods.push(method);
    } catch (error) {
        sendCoreMessage(createResponseMessage(responseID, false, { error }));

        return Promise.resolve();
    }

    const sendCoreMessageWithCallId = createSendCoreMessageWithCallId(
        sendCoreMessage,
        method.callId,
    );
    const methodContext: CoreContext = {
        ...context,
        sendCoreMessage: sendCoreMessageWithCallId,
    };

    // this method is not using the device, there is no need to acquire
    if (!method.useDevice) {
        try {
            const response = await method.run({
                sendCoreMessage: sendCoreMessageWithCallId,
                createUiPromise: uiPromises.create,
            });
            sendCoreMessageWithCallId(createResponseMessage(method.responseID, true, response));
        } catch (error) {
            sendCoreMessageWithCallId(createResponseMessage(method.responseID, false, { error }));
        }

        return Promise.resolve();
    }

    return await onCallDevice(methodContext, message, method);
};

const onCallDevice = async (
    context: CoreContext,
    message: CoreCallMessage,
    method: AbstractMethod<any>,
): Promise<void> => {
    const { deviceList, callMethods, sendCoreMessage, logger } = context;
    const responseID = message.id;

    // Wait for an earlier firmware update, as the device reboots during it.
    await context.getFirmwareUpdate();

    // find device
    const device = takeDevice(context, responseID, message.payload.device);
    // Wait until the device is free: after the calls before this one, in their order, and after the
    // first run of a device which didn't finish loading (@see DeviceList._createAndSaveDevice).
    // Nothing awaits between here and `device.run`, as all the calls waiting for the device wake
    // together and the first to start makes the others wait again.
    while (device.currentRun) {
        await device.currentRun;
    }

    // Answered while waiting, like a cancelled call.
    if (!callMethods.includes(method)) {
        sendCoreMessage(createDeviceMessage(DEVICE.CALL_END, device.toMessageObject()));

        return;
    }

    // Set only now: a cancel interrupts the device of a method which has one
    // (@see abortRunningCall), and while waiting that would stop the call running on it.
    method.setDevice(device);

    // set device instance. default is 0
    device.setInstance(message.payload.device?.instance);
    device.setState(method.deviceState);

    // device is available
    // set public variables, listeners and run method
    registerDeviceEvents(context, method)(device);

    // Must run here, before `device.run` reads `useCardanoDerivation` below.
    method.resolveCardanoCapability();

    let messageResponse: CoreEventMessage;

    try {
        const innerAction = () =>
            inner(context, method, device).then(response => {
                messageResponse = response;
            });

        await device.run(innerAction, {
            keepSession: method.keepSession,
            skipFinalReload: method.skipFinalReload,
            useCardanoDerivation: method.useCardanoDerivation,
        });
    } catch (error) {
        // just a log proving that cause propagates all the way up
        if (error.cause) {
            logger.debug('device.run error caught, caused by:', error.cause);
        }
        // corner case: Device was disconnected during authorization
        // this device_id needs to be stored and penalized with delay on future connection
        // this solves issue with U2F login (leaves space for requests from services which aren't using trezord)
        if (error.code === 'Device_Disconnected') {
            deviceList.addAuthPenalty(device);
        }

        if (method) {
            // corner case:
            // thrown while acquiring device
            // it's a race condition between two tabs
            // workaround is to enumerate transport again and report changes to get a valid session number
            if (
                deviceList.isConnected() &&
                error.message === TRANSPORT_ERROR.SESSION_WRONG_PREVIOUS
            ) {
                await deviceList.enumerate();
            }
            // Like the success response in `inner`, so the host knows which device a failed call ran
            // on. Runtime-only; the typed `Err` branch does not declare it.
            messageResponse = createResponseMessage(
                method.responseID,
                false,
                { error },
                getDeviceIdentity(device),
            );
        }
    } finally {
        // Work done
        sendCoreMessage(createDeviceMessage(DEVICE.CALL_END, device.toMessageObject()));

        if (
            method.keepSession &&
            method.deviceState &&
            method.deviceState.sessionId !== device.getState()?.sessionId
        ) {
            // if session was changed from the one that was sent, send a device changed event
            device.emitDeviceChanged();
        }

        // TODO: This requires a massive refactoring https://github.com/trezor/trezor-suite/issues/5323
        // @ts-expect-error TODO: messageResponse should be assigned from the response of "inner" function
        const response = messageResponse;

        if (response) {
            // remove all listeners
            device.eventNames().forEach(e => device.removeAllListeners(e as keyof DeviceEvents));

            closePopup(context);
            cleanup(context, device);

            if (method) {
                method.dispose();
            }

            if (response.success) {
                deviceList.removeAuthPenalty(device);
            }

            sendCoreMessage(response);
        }
    }
};

/**
 * firmwareUpdate is the only procedure that expects device disconnecting and reconnecting during
 * the process. Due to this it can't be handled just like regular methods using onCall function. In
 * onCall, disconnecting device means that call immediately returns error.
 */
const onFirmwareUpdate = async (
    context: CoreContext,
    message: CoreCallMessage<'firmwareUpdate'>,
) => {
    const { deviceList, uiPromises, logger, signal, sendCoreMessage } = context;

    // Wait for an earlier firmware update, as the device reboots during it.
    await context.getFirmwareUpdate();

    // Like a device call, the update takes its device until it answers, also while it waits for the
    // calls before it on the device (@see onCallDevice).
    const device = takeDevice(context, message.id, { path: message.payload.device?.path });
    while (device.currentRun) {
        await device.currentRun;
    }

    // The transport can stop while the update waits for its device.
    if (!deviceList.isConnected()) {
        const error = ERRORS.TypedError('Transport_Missing');
        sendCoreMessage(createDeviceMessage(DEVICE.CALL_END, device.toMessageObject()));
        sendCoreMessage(createResponseMessage(message.id, false, { error }));
        throw error;
    }
    // The device gets a new path with every reboot. The update ends on the only device of its kind,
    // as it finds the device after each reboot, and answers with it like device calls answer with
    // the device they ran on.
    const answer = (success: boolean, payload: unknown) => {
        const endDevice = deviceList.getOnlyDevice(device.descriptor.apiType) ?? device;
        sendCoreMessage(createDeviceMessage(DEVICE.CALL_END, endDevice.toMessageObject()));
        sendCoreMessage(
            createResponseMessage(message.id, success, payload, getDeviceIdentity(endDevice)),
        );
    };

    return await onCallFirmwareUpdate({
        device,
        params: message.payload,
        context: {
            deviceList,
            postMessage: createSendCoreMessageWithCallId(sendCoreMessage, message.payload.callId),
            log: logger,
            abortSignal: signal,
            registerEvents: registerDeviceEvents(context),
            uiPromises,
        },
    })
        .then(payload => answer(true, payload))
        .catch(error => {
            answer(false, { error });
            throw error;
        });
};

const isFirmwareUpdate = (message: CoreCallMessage): message is CoreCallMessage<'firmwareUpdate'> =>
    message.payload.method === 'firmwareUpdate';

/**
 * Clean up all variables and references.
 * @returns {void}
 * @memberof Core
 */
const cleanup = ({ uiPromises, logger }: CoreContext, device?: Device) => {
    uiPromises.clear(device);
    logger.debug('Cleanup...');
};

/**
 * Force close popup.
 * @returns {void}
 * @memberof Core
 */
const closePopup = ({ sendCoreMessage }: CoreContext) => {
    sendCoreMessage(createUiEventMessage(UI_EVENTS.CLOSE_UI_WINDOW));
};

/**
 * Handle button request from Device.
 * @param {Device} device
 * @param {string} protobuf.ButtonRequest
 * @returns {Promise<void>}
 * @memberof Core
 */
const onDeviceButtonHandler =
    (device: Device, context: CoreContext, method?: AbstractMethod<any>) =>
    ({ payload: request }: DeviceEvents['button']) => {
        const { sendCoreMessage } = context;
        const data =
            typeof method?.getButtonRequestData === 'function'
                ? method?.getButtonRequestData(request.code, request.name)
                : undefined;
        // request view
        sendCoreMessage(
            createDeviceMessage(DEVICE.BUTTON, { ...request, device: device.toMessageObject() }),
        );
        sendCoreMessage(
            createUiEventMessage(UI_EVENTS.BUTTON_REQUEST, {
                ...request,
                device: device.toMessageObject(),
                data,
            }),
        );
    };

const onDevicePinHandler =
    (device: Device, context: CoreContext) =>
    async ({ type, callback }: DeviceEvents['pin']) => {
        const { uiPromises, sendCoreMessage } = context;
        // create ui promise
        const uiPromise = uiPromises.create(UI_RESPONSE.RECEIVE_PIN, device);
        // request pin view
        sendCoreMessage(
            createUiRequestMessage(
                UI_REQUESTS.REQUEST_PIN,
                { device: device.toMessageObject(), type },
                { requestId: uiPromise.requestId },
            ),
        );
        // wait for pin
        try {
            const uiResp = await uiPromise.promise;
            if (uiResp.payload == null) {
                callback({
                    success: false,
                    error: new Error(`${UI_RESPONSE.RECEIVE_PIN} missing payload`),
                });
            } else {
                callback({ success: true, payload: uiResp.payload });
            }
        } catch (error) {
            callback({ success: false, error });
        }
    };

const onDeviceWordHandler =
    (device: Device, context: CoreContext) =>
    async ({ type, callback }: DeviceEvents['word']) => {
        const { uiPromises, sendCoreMessage } = context;
        // create ui promise
        const uiPromise = uiPromises.create(UI_RESPONSE.RECEIVE_WORD, device);
        sendCoreMessage(
            createUiRequestMessage(
                UI_REQUESTS.REQUEST_WORD,
                { device: device.toMessageObject(), type },
                { requestId: uiPromise.requestId },
            ),
        );
        // wait for word
        try {
            const uiResp = await uiPromise.promise;
            if (uiResp.payload == null) {
                callback({
                    success: false,
                    error: new Error(`${UI_RESPONSE.RECEIVE_WORD} missing payload`),
                });
            } else {
                callback({ success: true, payload: uiResp.payload });
            }
        } catch (error) {
            callback({ success: false, error });
        }
    };

const onDevicePassphraseHandler =
    (device: Device, context: CoreContext) =>
    async ({ callback }: DeviceEvents['passphrase']) => {
        const { uiPromises, sendCoreMessage } = context;
        // create ui promise
        const uiPromise = uiPromises.create(UI_RESPONSE.RECEIVE_PASSPHRASE, device);
        // request passphrase view
        sendCoreMessage(
            createUiRequestMessage(
                UI_REQUESTS.REQUEST_PASSPHRASE,
                { device: device.toMessageObject() },
                { requestId: uiPromise.requestId },
            ),
        );
        // wait for passphrase
        try {
            const uiResp = await uiPromise.promise;
            if (uiResp.payload == null) {
                callback({
                    success: false,
                    error: new Error(`${UI_RESPONSE.RECEIVE_PASSPHRASE} missing payload`),
                });
            } else {
                callback({ success: true, payload: uiResp.payload });
            }
        } catch (error) {
            callback({ success: false, error });
        }
    };

/**
 * Handle passphrase request from Device and use empty
 * @param {Device} device
 * @param {Function} callback
 * @returns {Promise<void>}
 * @memberof Core
 */
const onEmptyPassphraseHandler =
    () =>
    ({ callback }: DeviceEvents['passphrase']) => {
        callback({ success: true, payload: { value: '' } });
    };

/**
 * Answer the device's mid-call WARD pull from the registered provider.
 *
 * The no-UI counterpart of the handlers above -- compare `onEmptyPassphraseHandler`: the answer
 * comes from host state, so there is no ui promise and nothing for the user to confirm. A
 * provider that throws fails the device call, which is the point: the device is blocked on the
 * wire and must be told, not left waiting.
 */
const onDeviceWardEntryHandler =
    (context: CoreContext) =>
    async ({ request, callback }: DeviceEvents['ward_entry']) => {
        try {
            callback({ success: true, payload: await context.wardProvider.serveEntry(request) });
        } catch (error) {
            callback({ success: false, error });
        }
    };

const onThpPairingHandler =
    (device: Device, context: CoreContext) =>
    async ({ callback, payload }: DeviceEvents['thp_pairing']) => {
        const { uiPromises, sendCoreMessage } = context;
        // create ui promise
        const uiPromise = uiPromises.create(UI_RESPONSE.RECEIVE_THP_PAIRING_TAG, device);

        sendCoreMessage(
            createUiRequestMessage(
                UI_REQUESTS.REQUEST_THP_PAIRING_TAG,
                {
                    device: device.toMessageObject(),
                    ...payload,
                },
                { requestId: uiPromise.requestId },
            ),
        );
        // wait for response
        try {
            const uiResp = await uiPromise.promise;
            if (uiResp.payload == null) {
                callback({
                    success: false,
                    error: new Error(`${UI_RESPONSE.RECEIVE_THP_PAIRING_TAG} missing payload`),
                });
            } else {
                callback({ success: true, payload: uiResp.payload });
            }
        } catch (error) {
            callback({ success: false, error });
        }
    };

const onThpCredentialsChangedHandler =
    (device: Device, context: CoreContext) =>
    (payload: DeviceEvents['device-thp_credentials_changed']) => {
        const { sendCoreMessage } = context;

        sendCoreMessage(
            createDeviceMessage(DEVICE.THP_CREDENTIALS_CHANGED, {
                device: device.toMessageObject(),
                ...payload,
            }),
        );
    };

const onThpPhaseChangedHandler =
    (device: Device, context: CoreContext) =>
    (payload: DeviceEvents['device-thp_pairing_status_changed']) => {
        const { sendCoreMessage } = context;

        sendCoreMessage(
            createDeviceMessage(DEVICE.THP_PAIRING_STATUS_CHANGED, {
                device: device.toMessageObject(),
                ...payload,
            }),
        );
    };

const registerDeviceEvents =
    (context: CoreContext, method?: AbstractMethod<any>) => (device: Device) => {
        device.removeAllListeners();
        device.on(DEVICE.BUTTON, onDeviceButtonHandler(device, context, method));
        device.on(DEVICE.PIN, onDevicePinHandler(device, context));
        device.on(DEVICE.WORD, onDeviceWordHandler(device, context));
        device.on(
            DEVICE.PASSPHRASE,
            (method?.useEmptyPassphrase ? onEmptyPassphraseHandler : onDevicePassphraseHandler)(
                device,
                context,
            ),
        );
        device.on(DEVICE.PASSPHRASE_ON_DEVICE, () => {
            context.sendCoreMessage(
                createUiEventMessage(UI_EVENTS.PASSPHRASE_ON_DEVICE, {
                    device: device.toMessageObject(),
                }),
            );
        });
        device.on(DEVICE.FIRMWARE_VERSION_CHANGED, payload => {
            context.sendCoreMessage(createDeviceMessage(DEVICE.FIRMWARE_VERSION_CHANGED, payload));
        });
        device.on(DEVICE.THP_PAIRING, onThpPairingHandler(device, context));
        device.on(DEVICE.THP_CREDENTIALS_CHANGED, onThpCredentialsChangedHandler(device, context));
        device.on(DEVICE.THP_PAIRING_STATUS_CHANGED, onThpPhaseChangedHandler(device, context));
        device.on(DEVICE.WARD_ENTRY, onDeviceWardEntryHandler(context));
    };

// When `callId` is provided, the abort is scoped to the single method whose
// AbstractMethod.callId matches. Other in-flight methods, devices and UI
// promises remain untouched. When `callId` is undefined, all in-flight work
// is aborted (legacy behavior).
const abortRunningCall = (context: CoreContext, error: TrezorError, callId?: string) => {
    const { uiPromises, deviceList, callMethods, sendCoreMessage } = context;

    if (callId) {
        const method = callMethods.find(m => m.callId === callId);
        if (!method) {
            return;
        }

        if (method.device?.isUsedHere()) {
            // Aborting the device session causes device.run to reject which
            // propagates through the onCallDevice try/catch block and emits
            // the response for this method only.
            method.device.interrupt(error);
        } else {
            // Method has not acquired a device yet. Respond directly and
            // let sendCoreMessage's RESPONSE_EVENT handler prune callMethods.
            sendCoreMessage(createResponseMessage(method.responseID, false, { error }));
        }

        return;
    }

    // Device was already acquired. Try to interrupt running action which will throw error from onCall try/catch block
    if (deviceList.isConnected() && deviceList.getDeviceCount() > 0) {
        deviceList.getAllDevices().forEach(d => {
            if (d.isUsedHere()) {
                d.interrupt(error);
            } else {
                const success = uiPromises.resolve({ type: DEVICE.DISCONNECT, payload: undefined });
                if (!success) {
                    callMethods.forEach(m => {
                        sendCoreMessage(createResponseMessage(m.responseID, false, { error }));
                    });
                    callMethods.splice(0, callMethods.length);
                }
            }
        });
        // Waiting for device. Throw error before onCall try/catch block
    } else {
        uiPromises.rejectAll(error);
    }
    cleanup(context);
};

// Handle an explicit cancel() call (always produces Method_Cancel)
const onCallCancel = (context: CoreContext, reason?: string, callId?: string) => {
    abortRunningCall(context, ERRORS.TypedError('Method_Cancel', reason), callId);
};

const initDeviceList = (context: CoreContext) => {
    const { deviceList, sendCoreMessage, logger } = context;

    deviceList.on(DEVICE.CONNECT, device => {
        sendCoreMessage(createDeviceMessage(DEVICE.CONNECT, device.toMessageObject()));
    });

    deviceList.on(DEVICE.CONNECT_UNACQUIRED, device => {
        sendCoreMessage(createDeviceMessage(DEVICE.CONNECT_UNACQUIRED, device.toMessageObject()));
    });

    deviceList.on(DEVICE.DISCONNECT, device => {
        sendCoreMessage(createDeviceMessage(DEVICE.DISCONNECT, device.toMessageObject()));
    });

    deviceList.on(DEVICE.CHANGED, device => {
        sendCoreMessage(createDeviceMessage(DEVICE.CHANGED, device.toMessageObject()));
    });

    deviceList.on(DEVICE.TREZOR_PUSH_NOTIFICATION, payload => {
        sendCoreMessage(
            createDeviceMessage(DEVICE.TREZOR_PUSH_NOTIFICATION, {
                device: payload.device.toMessageObject(),
                mode: payload.mode,
                type: payload.type,
            }),
        );
    });

    deviceList.on(TRANSPORT.START, transport =>
        sendCoreMessage(createTransportMessage(TRANSPORT.START, transport)),
    );

    deviceList.on(TRANSPORT.ERROR, error => {
        logger.warn('TRANSPORT.ERROR', error.error);
        sendCoreMessage(createTransportMessage(TRANSPORT.ERROR, error));
    });
};

/**
 * An event emitter for communication with parent
 * @extends EventEmitter
 * @memberof Core
 */
export class Core extends EventEmitter {
    private abortController = new AbortController();
    private callMethods: AbstractMethod<any>[] = []; // generic type is irrelevant. only common functions are called at this level
    private firmwareUpdate = Promise.resolve();
    private uiPromises = createUiPromiseManager();

    private createLogger: CreateLogger = noopCreateLogger;
    private coreLogger: Logger = noopLogger;
    private wardProvider: WardProvider = createWardProviderStub(noopLogger);

    private _deviceList?: IDeviceList;
    private get deviceList() {
        return this._deviceList ?? throwError('Core not initialized: deviceList');
    }

    private sendCoreMessage(message: CoreEventMessage) {
        if (message.event === RESPONSE_EVENT) {
            const index = this.callMethods.findIndex(call => call?.responseID === message.id);
            if (index >= 0) {
                this.callMethods.splice(index, 1);
            }
        }
        this.emit(CORE_EVENT, message);
    }

    private getCoreContext() {
        return {
            signal: this.abortController.signal,
            uiPromises: this.uiPromises,
            deviceList: this.deviceList,
            logger: this.coreLogger,
            wardProvider: this.wardProvider,
            callMethods: this.callMethods,
            getFirmwareUpdate: () => this.firmwareUpdate,
            sendCoreMessage: this.sendCoreMessage.bind(this),
        };
    }

    handleMessage(message: CoreRequestMessage) {
        this.coreLogger.debug('handleMessage', message.type);

        switch (message.type) {
            case CORE_CALL_CANCEL:
                onCallCancel(
                    this.getCoreContext(),
                    message.payload?.reason,
                    message.payload?.callId,
                );
                break;

            case TRANSPORT.SET_TRANSPORTS:
                settingsStore.update({ transports: message.payload.transports });
                resetTransports(this.getCoreContext());
                break;

            case SET_ENABLED_NETWORKS:
                enabledNetworksStore.add(message.payload);
                break;

            case TRANSPORT.REQUEST_DEVICE:
                /**
                 * after pairing with device is requested in native context, for example see
                 * requestWebUSBDevice in connect-web/src/index, this is used to trigger transport
                 * enumeration
                 */
                if (this.deviceList.isConnected()) {
                    this.deviceList.enumerate();
                }
                break;

            // messages from UI (popup/modal...)
            case UI_RESPONSE.RECEIVE_CONFIRMATION:
            case UI_RESPONSE.RECEIVE_PIN:
            case UI_RESPONSE.RECEIVE_PASSPHRASE:
            case UI_RESPONSE.RECEIVE_THP_PAIRING_TAG:
            case UI_RESPONSE.RECEIVE_WORD:
            case UI_RESPONSE.RECEIVE_DISCOVERY_ACCOUNT_INFO:
                this.uiPromises.resolve(message);
                break;
            case UI_RESPONSE.RECEIVE_FIRMWARE: {
                const localFirmwares = message.payload && parseLocalFirmwares(message.payload);
                if (localFirmwares) {
                    localFirmwareStore.set(localFirmwares);
                }
                break;
            }

            // message from index
            case CORE_CALL:
                if (isFirmwareUpdate(message)) {
                    // Caught, as device calls wait for it (@see onCallDevice).
                    this.firmwareUpdate = onFirmwareUpdate(this.getCoreContext(), message).catch(
                        error => {
                            this.coreLogger.error('onFirmwareUpdate', error);
                        },
                    );
                } else {
                    onCall(this.getCoreContext(), message).catch(error => {
                        this.coreLogger.error('onCall', error);
                    });
                }
        }
    }

    dispose() {
        this.removeAllListeners();
        this.abortController.abort();
        this.deviceList.dispose();
    }

    async init(
        settings: ConnectSettings,
        onCoreEvent: (message: CoreEventMessage) => void,
        logWriterFactory?: () => LogWriter | undefined,
    ) {
        if (logWriterFactory) {
            setLogWriter(logWriterFactory);
        }

        // Logger factory comes from the host composition root and must be ready before DeviceList
        // is created because device discovery/handshake can log during init.
        this.createLogger = settings.createLogger ?? noopCreateLogger;
        this.coreLogger = this.createLogger('Core');

        // Registered on every startup, host-supplied or not: a device that pulls mid-call is
        // waiting on the wire, so the stub answering with an error beats having no answerer.
        this.wardProvider =
            settings.wardProvider ?? createWardProviderStub(this.createLogger('WardProvider'));
        this.coreLogger.debug(
            'ward provider',
            settings.wardProvider ? 'supplied by host' : 'stub (serveEntry not implemented)',
        );

        try {
            // enabledNetworks has its own store (the single source of truth); keep it out of
            // settingsStore so no reader picks up a stale, unsanitized snapshot.
            settingsStore.set({ ...settings, enabledNetworks: undefined });
            enabledNetworksStore.set(settings.enabledNetworks ?? []);

            const config =
                (await getRemoteFirmwareConfig(settings.firmwareChannel ?? 'production')) ??
                getLocalFirmwareConfig();
            firmwareReleaseStore.init(config);

            const localFirmwares =
                settings.localFirmwares && parseLocalFirmwares(settings.localFirmwares);
            if (localFirmwares) {
                localFirmwareStore.set(localFirmwares);
            }
            await loadProtobufModules();

            this._deviceList = new DeviceList({ createLogger: this.createLogger });
            initDeviceList(this.getCoreContext());
        } catch (error) {
            // TODO: kill app
            this.coreLogger.error('init', error);
            throw error;
        }

        const { transports } = settingsStore.get();

        this.on(CORE_EVENT, onCoreEvent);

        try {
            this.deviceList.init({ transports });
        } catch (error) {
            this.sendCoreMessage(createTransportMessage(TRANSPORT.ERROR, { error }));
            throw error;
        }
    }
}

const resetTransports = async ({ deviceList, sendCoreMessage }: CoreContext) => {
    const { transports } = settingsStore.get();

    try {
        await deviceList.init({ transports });
    } catch (error) {
        // do nothing
        sendCoreMessage(createTransportMessage(TRANSPORT.ERROR, { error }));
    }
};

const initCore = async (...params: Parameters<Core['init']>) => {
    const core = new Core();
    await core.init(...params);

    return core;
};

const disposeCore = (core: Core) => {
    core.dispose();
};

/** State initialization */
export const initCoreState = () => createLazy(initCore, disposeCore);
