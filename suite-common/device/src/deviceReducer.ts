import { isAnyOf } from '@reduxjs/toolkit';

import {
    type AcquiredDevice,
    type ButtonRequest,
    type TrezorDevice,
} from '@suite-common/suite-types';
import * as deviceUtils from '@suite-common/suite-utils';
import { isDeviceAcquired } from '@suite-common/suite-utils';
import {
    type Device,
    type DeviceState,
    type DeviceUniquePath,
    type Features,
    type KnownDevice,
} from '@trezor/connect';
import { type SerializedError } from '@trezor/connect-common/src/constants/errors';
import { isSameWallet, isStaticSessionId } from '@trezor/device-utils';
import {
    type ActionTypesDep,
    type ReducersDep,
    createReducerWithExtraDeps,
} from '@trezor/redux-utils';
import { type Err } from '@trezor/type-utils';

import { type DeviceStateActionPayload, deviceActions } from './deviceActions';
import { PORTFOLIO_TRACKER_DEVICE_ID } from './deviceConstants';

export type DeviceReducerState = {
    /**
     * This mainly servers as a list of WALLETS! But they are actually merged with DEVICE data.
     * `TrezorDevice` is a combined entity Wallet+Device.
     *
     * We partially persist this to remember WALLET data.
     * In future, this should ideally be separated, renamed to `wallets`, and device data moved to persistentDeviceDataReducer
     */
    devices: TrezorDevice[];

    /**
     * Pending button requests keyed by physical-device `path`: a prompt on the device does not
     * depend on the wallet instance/state. Never persisted.
     */
    buttonRequestsByPath: Record<DeviceUniquePath, ButtonRequest[]>;

    selectedDevice?: TrezorDevice;
    dismissedSecurityChecks?: {
        firmwareAuthenticity?: string[];
        discoveryEntropy?: string[];
    };
    lastConnectedAuthenticityChecks?: KnownDevice['authenticityChecks'];
    // Setting with no UI to toggle it on, used in tests to simulate various outcomes of entropy check failure
    simulatedEntropyCheckFail?: Err<SerializedError>;
};

export const deviceInitialState: DeviceReducerState = {
    devices: [],
    buttonRequestsByPath: {},
    selectedDevice: undefined,
};

export const deviceReducerInitialState = deviceInitialState;

export type DeviceRootState = {
    device: DeviceReducerState;
};

// Use the negated form as it better fits the call sites.
/** Returns true if device with given Features is not locked. */
const isUnlocked = (features: Features): boolean =>
    typeof features.unlocked === 'boolean'
        ? features.unlocked
        : // Older FW (<2.3.2) which doesn't have `unlocked` feature also doesn't have auto-lock and is always unlocked.
          true;

// A wallet created with a passphrase is available only while the passphrase protection is enabled.
const getIsWalletAvailable = (useEmptyPassphrase: boolean | undefined, features: Features) =>
    !!useEmptyPassphrase || !!features.passphrase_protection;

// Two states describe the same wallet when their `walletDescriptor` matches. The `deviceId` may
// differ for the same wallet: wiping and recovering the same seed mints a new hardware `device_id`
// while the seed, and therefore the wallet, is unchanged. Plain equality comes first so states
// that carry no `staticSessionId` still count as the same wallet, as they did before.
const describesSameWallet = (current: DeviceState, upcoming: DeviceState): boolean =>
    current.staticSessionId === upcoming.staticSessionId ||
    (isStaticSessionId(current.staticSessionId) &&
        isStaticSessionId(upcoming.staticSessionId) &&
        isSameWallet(current.staticSessionId, upcoming.staticSessionId));

/**
 * Local utility: get state in DeviceState format from AcquiredDevice in backwards compatible way
 * @param upcoming
 * @returns
 */
const mergeDeviceState = (
    device: AcquiredDevice,
    upcoming: Partial<AcquiredDevice>,
): DeviceState | undefined => {
    const currentState = device.state;

    // Device state is set explicitly via addAuthorizedDevice/setDeviceState. For the same wallet we only
    // sync the volatile sessionId and deriveCardano from connect, so the cardano-derived session is not
    // recreated (re-prompting the passphrase) on every cardano call. The staticSessionId itself is never
    // adopted here: the wallet stays keyed by the id it was authorized with, even when connect reports
    // a new deviceId after the device was wiped and recovered with the same seed.
    if (!currentState || !upcoming.state || !describesSameWallet(currentState, upcoming.state)) {
        return currentState;
    }

    return {
        ...currentState,
        sessionId: upcoming.state.sessionId,
        deriveCardano: upcoming.state.deriveCardano ?? currentState.deriveCardano,
    };
};

/**
 * Local utility: set updated fields for device
 * @param {AcquiredDevice} device
 * @param {Partial<AcquiredDevice>} upcoming
 * @returns {TrezorDevice}
 */
const merge = (
    device: AcquiredDevice,
    // this method can take the old string state type, since it's not used here
    upcoming: Partial<AcquiredDevice>,
): TrezorDevice => ({
    ...device,
    ...(({ state, ...rest }) => rest)(upcoming),
    id: upcoming.id ?? device.id,
    key: device.key,
    state: mergeDeviceState(device, upcoming),
    instance: device.instance,
    features: {
        // Don't override features if upcoming device is locked.
        // In such case the features are redacted i.e. all fields are `null`
        // but we still want to remember what the features are...
        ...(upcoming.features && isUnlocked(upcoming.features)
            ? upcoming.features
            : device.features),
        // ...except for `unlocked` and `busy` which should reflect the actual state of the device.
        unlocked: upcoming.features ? upcoming.features.unlocked : null,
        busy: upcoming.features?.busy,
    },
});

/**
 * Action handler: DEVICE.CONNECT + DEVICE.CONNECT_UNACQUIRED
 * @param {DeviceReducerState} draft
 * @param {Device} device
 * @returns
 */
const connectDevice = (draft: DeviceReducerState, { state, ...device }: Device) => {
    const currentTime = new Date().getTime();

    const deviceCommonFields = {
        connected: true,
        metadata: {},
        passwords: {},
        firstConnectedTimestamp:
            'firstConnectedTimestamp' in device
                ? Number(device.firstConnectedTimestamp ?? currentTime)
                : currentTime,
        ts: currentTime,
    };
    // connected device is unacquired/unreadable
    if (!device.features) {
        const knownDevices = draft.devices.filter(
            ({ descriptor }) =>
                descriptor?.id &&
                descriptor.id === device.descriptor?.id &&
                descriptor.apiType === device.descriptor?.apiType,
        );
        if (knownDevices.length > 0) {
            knownDevices.forEach(dd => {
                dd.connected = true;
                dd.available = true;
                dd.path = device.path;
                dd.status = device.status;
                dd.thp = device.thp;
            });

            return;
        }

        // check if device already exists in reducer
        const unacquiredDevices = draft.devices.filter(d => d.path === device.path);
        if (unacquiredDevices.length > 0) {
            // and ignore this action if so
            return;
        }
        draft.devices.push({
            ...device,
            ...deviceCommonFields,
            key: deviceUtils.generateDeviceKey(),
            available: false,
        });

        return;
    }

    const { features } = device;
    // find affected devices with current "device_id" (acquired only)
    const affectedDevices = draft.devices.filter(
        d => d.features && d.id === device.id,
    ) as AcquiredDevice[];
    // find unacquired device with current "path" (unacquired device will become acquired)
    const unacquiredDevices = draft.devices.filter(
        d => d.path.length > 0 && d.path === device.path,
    );
    // get not affected devices
    // and exclude unacquired devices with current "device_id" (they will become acquired)
    const otherDevices: TrezorDevice[] = draft.devices.filter(
        d => !affectedDevices.includes(d as AcquiredDevice) && !unacquiredDevices.includes(d),
    );

    // clear draft
    draft.devices.splice(0, draft.devices.length);
    // fill draft with not affected devices
    otherDevices.forEach(d => draft.devices.push(d));

    const deviceInstance = features.passphrase_protection
        ? deviceUtils.getNewInstanceNumber(draft.devices, device) || 1
        : undefined;

    const newDevice: TrezorDevice = {
        ...device,
        ...deviceCommonFields,
        // The entry replaced by this device (unacquired, or with a changed `id`) keeps its key.
        key: unacquiredDevices[0]?.key ?? deviceUtils.generateDeviceKey(),
        state,
        useEmptyPassphrase: undefined,
        remember: false,
        temporaryRemember: false,
        available: true,
        instance: deviceInstance,
    };

    // update affected devices
    if (affectedDevices.length > 0) {
        const changedDevices = affectedDevices.map(d => {
            // new connection is over bluetooth, existing one is usb. prioritize usb.
            if (
                d.descriptor.apiType !== 'bluetooth' &&
                d.connected &&
                device.descriptor.apiType === 'bluetooth'
            ) {
                return merge(d, { connected: true, available: true });
            }

            // change availability according to "passphrase_protection" field
            if (
                d.useEmptyPassphrase !== true &&
                isUnlocked(device.features) &&
                !features.passphrase_protection
            ) {
                return merge(d, { ...device, connected: true, available: false });
            }

            return merge(d, { ...device, connected: true, available: true });
        });

        // fill draft with affectedDevices values
        changedDevices.forEach(d => draft.devices.push(d));
    } else {
        // add new device
        draft.devices.push(newDevice);
    }
};

/**
 * Action handler: DEVICE.CHANGED
 * @param {DeviceReducerState} draft
 * @param {(Device | TrezorDevice)} device
 * @param {Partial<AcquiredDevice>} [extended]
 * @returns
 */
const changeDevice = (
    draft: DeviceReducerState,
    device: Device | TrezorDevice,
    extended: Partial<AcquiredDevice>,
) => {
    if (!device.features) {
        draft.devices.forEach(affectedDevice => {
            if (affectedDevice.path === device.path) {
                affectedDevice.status = device.status;
                affectedDevice.thp = device.thp;
            }
        });

        return;
    }

    // find devices with the same "device_id"
    const affectedDevices = draft.devices.filter(
        d =>
            d.features &&
            ((d.connected &&
                (d.id === device.id || (d.path.length > 0 && d.path === device.path))) ||
                // update "disconnected" remembered devices if in bootloader mode
                (d.mode === 'bootloader' && d.remember && d.id === device.id)),
    ) as AcquiredDevice[];

    const otherDevices = draft.devices.filter(d => !affectedDevices.includes(d as AcquiredDevice));
    // clear draft
    draft.devices.splice(0, draft.devices.length);
    // fill draft with not affected devices
    otherDevices.forEach(d => draft.devices.push(d));

    if (affectedDevices.length > 0) {
        const isDeviceUnlocked = isUnlocked(device.features);
        // merge incoming device with State
        const changedDevices = affectedDevices.map(d => {
            // new connection is over bluetooth, existing one is usb. prioritize usb.
            if (
                d.descriptor.apiType !== 'bluetooth' &&
                d.connected &&
                device.descriptor.apiType === 'bluetooth'
            ) {
                return d;
            }
            if (d.state && isDeviceUnlocked) {
                // if device is unlocked and authorized (with state) check availability.
                const available = getIsWalletAvailable(d.useEmptyPassphrase, device.features);

                return merge(d, { ...device, ...extended, available });
            }
            if (
                !d.state &&
                !device.features.passphrase_protection &&
                !isUnlocked(d.features) &&
                isDeviceUnlocked
            ) {
                // if device with passphrase disabled is not authorized (no state) and becomes unlocked update useEmptyPassphrase field (hidden/standard wallet)
                return merge(d, {
                    ...device,
                    ...extended,
                    available: true,
                    useEmptyPassphrase: true, // device with disabled passphrase_protection can have only standard wallet
                });
            }

            return merge(d, { ...device, ...extended });
        });
        // fill draft with affectedDevices values
        changedDevices.forEach(d => draft.devices.push(d));
    }
};

const addAuthorizedDevice = (
    draft: DeviceReducerState,
    { device, state, useEmptyPassphrase }: DeviceStateActionPayload,
) => {
    const { discovered, ...oldDevice } = device;
    const newDevice = {
        ...oldDevice,
        key: deviceUtils.generateDeviceKey(),
        metadata: {},
        passwords: {},
        remember: false,
        temporaryRemember: false,
        available: getIsWalletAvailable(useEmptyPassphrase, device.features),
        instance: deviceUtils.getNewInstanceNumber(draft.devices, device),
        walletNumber: deviceUtils.getNewWalletNumber(draft.devices, device),
        useEmptyPassphrase,
        state,
    };

    draft.devices.push(newDevice);
};

const setDeviceState = (
    draft: DeviceReducerState,
    { device, state, useEmptyPassphrase }: DeviceStateActionPayload,
) => {
    // change only acquired devices
    if (!device.features) return;

    const [targetDevice, ...otherDevices] = draft.devices.filter(
        d =>
            d.features &&
            d.connected &&
            d.instance === device.instance &&
            (d.id === device.id || (d.path.length > 0 && d.path === device.path)),
    );
    if (!targetDevice) return;

    if (otherDevices.length > 0) {
        console.error('there must be only one matching connected device');

        return;
    }

    // Refreshing the state of the same wallet is fine, overwriting another wallet is not.
    const currentStaticSessionId = targetDevice.state?.staticSessionId;
    if (currentStaticSessionId && !isSameWallet(currentStaticSessionId, state.staticSessionId)) {
        console.error('the device is already authorized with a different state');

        return;
    }

    // The accounts of an authorized wallet are bound to its static session id, so it must not change.
    // Connect reports a new deviceId for the same wallet after the device was wiped and recovered
    // with the same seed; the wallet keeps the staticSessionId it was authorized with.
    targetDevice.state = {
        ...state,
        staticSessionId: currentStaticSessionId ?? state.staticSessionId,
    };
    targetDevice.useEmptyPassphrase = useEmptyPassphrase;
    targetDevice.walletNumber = deviceUtils.getNewWalletNumber(draft.devices, device);
    delete targetDevice.discovered;
};

/**
 * Action handler: DEVICE.DISCONNECT
 * @param {DeviceReducerState} draft
 * @param {Device} device
 */
const disconnectDevice = (draft: DeviceReducerState, device: TrezorDevice) => {
    // Must run before the `path` of remembered devices is blanked below.
    if (device.path) delete draft.buttonRequestsByPath[device.path];

    // find all devices with "path"
    const affectedDevices = draft.devices.filter(d => d.path === device.path);
    affectedDevices.forEach(d => {
        // do not remove devices with state, they are potential candidates to remember if not remembered already
        const skip = d.features && d.remember;
        if (skip) {
            d.connected = false;
            d.available = false;
            // @ts-expect-error
            d.path = '';
        } else {
            draft.devices.splice(draft.devices.indexOf(d), 1);
        }
    });

    if (isDeviceAcquired(device)) {
        draft.lastConnectedAuthenticityChecks = device.authenticityChecks;
    }
};

/**
 * Action handler: SUITE.SELECT_DEVICE
 * @param {DeviceReducerState} draft
 * @param {TrezorDevice} [device]
 * @returns
 */
const updateTimestamp = (draft: DeviceReducerState, device?: TrezorDevice) => {
    // only acquired devices
    if (!device?.features) return;
    const index = deviceUtils.findInstanceIndex(draft.devices, device);
    if (!draft.devices[index]) return;
    // update timestamp
    const currentTime = new Date().getTime();
    draft.devices[index].ts = currentTime;
    draft.devices[index].firstConnectedTimestamp =
        draft.devices[index].firstConnectedTimestamp ?? currentTime;
};

/**
 * Action handler: SUITE.CREATE_DEVICE_INSTANCE
 * @param {DeviceReducerState} draft
 * @param {TrezorDevice} device
 * @returns
 */
// TODO: this now can only be used for imported device!
const createInstance = (draft: DeviceReducerState, device: TrezorDevice) => {
    // only acquired devices
    if (!device?.features) return;

    const isPortfolioTrackerDevice = device.id === PORTFOLIO_TRACKER_DEVICE_ID;

    const currentTime = new Date().getTime();
    const newDevice: TrezorDevice = {
        ...device,
        key: isPortfolioTrackerDevice ? device.key : deviceUtils.generateDeviceKey(),
        remember: true,
        // In mobile app, we need to keep device state defined by the constant
        // to be able to filter device accounts for portfolio tracker
        state: isPortfolioTrackerDevice ? device.state : undefined,
        walletNumber: undefined,
        ts: currentTime,
        firstConnectedTimestamp: device.firstConnectedTimestamp ?? currentTime,
        metadata: {},
        passwords: {},
    };
    draft.devices.push(newDevice);
};

/**
 * Action handler: SUITE.REMEMBER_DEVICE
 * Set `remember` field for a single device instance
 * @param {DeviceReducerState} draft
 * @param {TrezorDevice} device
 * @param {boolean} shouldRemember
 */
const remember = (draft: DeviceReducerState, device: TrezorDevice, shouldRemember: boolean) => {
    // only acquired devices
    if (!device?.features) return;
    draft.devices.forEach(d => {
        if (deviceUtils.isSelectedInstance(device, d)) {
            d.remember = shouldRemember;
        }
    });
};

/**
 * This actions is used to temporary remember device for fw update
 * @param {DeviceReducerState} draft
 * @param {TrezorDevice} device
 * @param {boolean} temporaryRemember
 */
const setTemporaryRememberedDevice = (
    draft: DeviceReducerState,
    device: TrezorDevice,
    temporaryRemember: boolean,
) => {
    if (!device?.features) return;
    const index = deviceUtils.findInstanceIndex(draft.devices, device);
    const selectedInstance = draft.devices[index];
    if (!selectedInstance) return;

    if (temporaryRemember && !selectedInstance.remember) {
        selectedInstance.temporaryRemember = true;
        selectedInstance.remember = true;
    } else if (!temporaryRemember && selectedInstance.temporaryRemember) {
        selectedInstance.temporaryRemember = false;
        selectedInstance.remember = false;
    }
};

/**
 * Action handler: SUITE.FORGET_DEVICE
 * Remove all device instances
 * @param {DeviceReducerState} draft
 * @param {TrezorDevice} device
 * @returns
 */
const forget = (draft: DeviceReducerState, device: TrezorDevice) => {
    // only acquired devices
    if (!device?.features) return;
    const index = deviceUtils.findInstanceIndex(draft.devices, device);
    if (!draft.devices[index]) return;
    const others = deviceUtils.getDeviceInstances(device, draft.devices, true);
    if (device.connected && others.length < 1) {
        // do not forget the last instance, just reset state
        draft.devices[index].thp = undefined;
        draft.devices[index].state = undefined;
        draft.devices[index].walletNumber = undefined;

        draft.devices[index].useEmptyPassphrase = undefined;

        // set remember to false to make it disappear after device is disconnected
        draft.devices[index].remember = false;
        draft.devices[index].metadata = {};
        draft.devices[index].passwords = {};
    } else {
        draft.devices.splice(index, 1);
    }
};

const addButtonRequest = (
    draft: DeviceReducerState,
    path: DeviceUniquePath,
    buttonRequest: ButtonRequest,
) => {
    // An entry under an empty path could never be read or removed.
    if (!path) return;
    (draft.buttonRequestsByPath[path] ??= []).push(buttonRequest);
};

const removeButtonRequests = (draft: DeviceReducerState, path?: DeviceUniquePath) => {
    if (!path) return;
    delete draft.buttonRequestsByPath[path];
};

// called after successful wipeDevice
const requestDeviceReconnect = (draft: DeviceReducerState) => {
    // only acquired devices
    if (!draft.selectedDevice?.features) return;
    const index = deviceUtils.findInstanceIndex(draft.devices, draft.selectedDevice);
    if (!draft.devices[index]) return;
    draft.selectedDevice.reconnectRequested = true;
    draft.devices[index].reconnectRequested = true;
};

export type DeviceReducerDeps = ActionTypesDep<
    'setDeviceMetadata' | 'setDeviceMetadataPasswords' | 'storageLoad'
> &
    ReducersDep<
        'setDeviceMetadataPasswordsReducer' | 'setDeviceMetadataReducer' | 'storageLoadDevices'
    >;

export const prepareDeviceReducer = createReducerWithExtraDeps(
    deviceInitialState,
    (builder, extra: DeviceReducerDeps) => {
        builder
            .addCase(deviceActions.deviceChanged, (state, { payload }) => {
                changeDevice(state, payload, { connected: true, available: true });
            })
            .addCase(deviceActions.setDeviceState, (state, { payload }) => {
                setDeviceState(state, payload);
            })
            .addCase(deviceActions.addAuthorizedDevice, (state, { payload }) => {
                addAuthorizedDevice(state, payload);
            })
            .addCase(deviceActions.deviceDisconnect, (state, { payload }) => {
                disconnectDevice(state, payload);
            })
            .addCase(deviceActions.setRememberDevice, (state, { payload }) => {
                remember(state, payload.device, payload.remember);
            })
            .addCase(deviceActions.setTemporaryRememberedDevice, (state, { payload }) => {
                setTemporaryRememberedDevice(state, payload.device, payload.temporaryRemember);
            })
            .addCase(deviceActions.forgetDevice, (state, { payload }) => {
                forget(state, payload.device);
            })
            .addCase(deviceActions.addButtonRequest, (state, { payload }) => {
                addButtonRequest(state, payload.path, payload.buttonRequest);
            })
            .addCase(deviceActions.removeButtonRequests, (state, { payload }) => {
                removeButtonRequests(state, payload.path);
            })
            .addCase(deviceActions.requestDeviceReconnect, state => {
                requestDeviceReconnect(state);
            })
            .addCase(deviceActions.selectDevice, (state, { payload }) => {
                updateTimestamp(state, payload);
                state.selectedDevice = payload;
            })
            .addCase(deviceActions.updateSelectedDevice, (state, { payload }) => {
                state.selectedDevice = payload;
            })
            .addCase(deviceActions.dismissFirmwareAuthenticityCheck, (state, { payload }) => {
                if (!state.dismissedSecurityChecks) {
                    state.dismissedSecurityChecks = {};
                }
                if (!state.dismissedSecurityChecks.firmwareAuthenticity) {
                    state.dismissedSecurityChecks.firmwareAuthenticity = [];
                }
                // The array only grows; there is no mechanism to undo a dismissal → start displaying Device Compromised again.
                // That's intentional – this data is not persisted, it's session-scoped → reloading the app refreshes it.
                state.dismissedSecurityChecks.firmwareAuthenticity.unshift(payload);
            })
            .addCase(deviceActions.dismissDiscoveryEntropyCheck, (state, { payload }) => {
                if (!state.dismissedSecurityChecks) {
                    state.dismissedSecurityChecks = {};
                }
                if (!state.dismissedSecurityChecks.discoveryEntropy) {
                    state.dismissedSecurityChecks.discoveryEntropy = [];
                }
                // The array only grows; there is no mechanism to undo a dismissal → start displaying Device Compromised again.
                // That's intentional – this data is not persisted, it's session-scoped → reloading the app refreshes it.
                state.dismissedSecurityChecks.discoveryEntropy.unshift(payload);
            })
            .addCase(extra.actionTypes.setDeviceMetadata, extra.reducers.setDeviceMetadataReducer)
            .addCase(
                extra.actionTypes.setDeviceMetadataPasswords,
                extra.reducers.setDeviceMetadataPasswordsReducer,
            )
            .addCase(extra.actionTypes.storageLoad, extra.reducers.storageLoadDevices)
            .addCase(deviceActions.createDeviceInstance, (state, { payload }) => {
                createInstance(state, payload.device);
            })
            .addCase(deviceActions.setDiscovered, (state, { payload }) => {
                const device = state.devices.find(
                    d => d.state?.staticSessionId === payload.staticSessionId,
                );
                if (device) device.discovered = payload.success;
            })
            .addCase(deviceActions.setSimulatedEntropyCheckFail, (state, { payload }) => {
                state.simulatedEntropyCheckFail = payload;
            })
            .addMatcher(
                isAnyOf(deviceActions.connectDevice, deviceActions.connectUnacquiredDevice),
                (state, { payload: { device } }) => {
                    connectDevice(state, device);
                },
            );
    },
);
