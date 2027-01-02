import {
    type AnalyticsDep,
    type DeviceTutorialResult,
    type DeviceTutorialSource,
    events,
} from '@suite-common/analytics';
import {
    type BluetoothDeviceCommon,
    type ForgetBluetoothDeviceDep,
    type WithBluetoothState,
    bluetoothActions,
    selectKnownDeviceByDeviceId,
} from '@suite-common/bluetooth';
import {
    DEVICE_MODULE_PREFIX,
    type DeviceRootState,
    PORTFOLIO_TRACKER_DEVICE_ID,
    acquireDeviceThunk,
    deviceActions,
    portfolioTrackerDevice,
    selectDeviceById,
    selectDeviceThunk,
    selectDevices,
    selectNewlyConnectedDeviceThunk,
    selectPhysicalDeviceWallets,
    selectSelectedDevice,
    shouldDeviceBeRemembered,
    sortDevices,
} from '@suite-common/device';
import {
    type FirmwareRootState,
    selectIsFirmwareInstallationRunning,
} from '@suite-common/firmware';
import {
    type PersistentDeviceDataRootState,
    persistentDeviceDataActions,
    selectPersistentDeviceDataById,
} from '@suite-common/persistent-device-data';
import { type OpenModalDep, type TrezorDevice } from '@suite-common/suite-types';
import {
    getDeviceInstances,
    getFirstDeviceInstance,
    getIsDeviceBecomingAcquired,
    getIsDeviceBecomingConnected,
    getIsThpDevice,
    getSelectedDevice,
} from '@suite-common/suite-utils';
import { removeThpCredentialsThunk } from '@suite-common/thp';
import { notificationsActions } from '@suite-common/toast-notifications';
import { type AccountKey, type GetTradedAccountKeysDep } from '@suite-common/wallet-types';
import { getAddressForNetworkType } from '@suite-common/wallet-utils';
import TrezorConnect, {
    type Address,
    type CardanoAddress,
    type Response as ConnectResponse,
    DEVICE,
    type Device,
    asBluetoothDeviceId,
} from '@trezor/connect';
import {
    getAddressParameters,
    getDerivationType,
    getNetworkId,
    getProtocolMagic,
} from '@trezor/network-cardano-suite-common';
import { type WithServices, createThunk } from '@trezor/redux-utils';
import { exhaustive } from '@trezor/type-utils';
import { isChanged } from '@trezor/utils';

import { type AccountsRootState } from '../accounts/accountsReducer';
import { selectAccountByKey } from '../accounts/accountsSelectors';
import { setAutoEjectEnabled } from '../settings/walletSettingsActions';
import {
    type WalletSettingsRootState,
    selectIsDeviceAutoEjectEnabled,
} from '../settings/walletSettingsReducer';

export type HandleDeviceDisconnectThunkState = DeviceRootState;

/**
 * Triggered by `@trezor/connect DEVICE_EVENT`
 * @param {Device} device
 */
export const handleDeviceDisconnectThunk = createThunk<
    void,
    Device | TrezorDevice,
    { state: HandleDeviceDisconnectThunkState }
>(`${DEVICE_MODULE_PREFIX}/handleDeviceDisconnect`, (device, { dispatch, getState }) => {
    const selectedDevice = selectSelectedDevice(getState());
    if (!selectedDevice) return;
    if (selectedDevice.path !== device.path) return;

    const devices = selectDevices(getState());

    // selected device is disconnected, decide what to do next
    // device is still present in reducer (remembered or candidate to remember)
    const devicePresent = getSelectedDevice(selectedDevice, devices);
    const deviceInstances = getDeviceInstances(selectedDevice, devices);
    if (deviceInstances.length > 0) {
        // if selected device is gone from reducer, switch to first instance
        if (!devicePresent) {
            dispatch(selectDeviceThunk({ device: deviceInstances[0] }));
        }

        return;
    }

    const available = getFirstDeviceInstance(devices);
    dispatch(selectDeviceThunk({ device: available[0] }));
});

type ForgetDisconnectedDevicesThunkParams = {
    device: Device | TrezorDevice;
    forceForget?: boolean;
};

type ForgetDisconnectedDevicesThunkState = DeviceRootState;

/**
 * Triggered by `@trezor/connect DEVICE_EVENT` via suiteMiddleware
 * Remove all data related to all instances of disconnected device if they are not remembered
 * @param {Device} device
 */
export const forgetDisconnectedDevicesThunk = createThunk<
    void,
    ForgetDisconnectedDevicesThunkParams,
    { state: ForgetDisconnectedDevicesThunkState }
>(`${DEVICE_MODULE_PREFIX}/forgetDisconnectedDevices`, (params, { dispatch, getState }) => {
    const { device, forceForget = false } = params;
    const devices = selectDevices(getState());
    const deviceInstances = devices.filter(d => d.id === device.id);

    deviceInstances.forEach(d => {
        if (
            d.features &&
            (forceForget ||
                !d.remember ||
                // Forget if not in normal state
                !d.id ||
                !d.state ||
                d.mode !== 'normal')
        ) {
            dispatch(deviceActions.forgetDevice({ device: d }));
        }
    });
});

type ObserveSelectedDeviceResult = {
    isDeviceChanged: boolean;
    isDeviceBecomingAcquired: boolean;
    isDeviceBecomingConnected: boolean;
};

type ObserveSelectedDeviceThunkState = DeviceRootState;

/**
 * Keep selected device synchronized with the `devices` reducer, because selected device is a copy
 * of one of the `devices` (and those are updated via DEVICE.CHANGED. etc.).
 * Called from `suiteMiddleware` (Desktop) or `deviceMiddleware` (Mobile).
 */
export const observeSelectedDeviceThunk = createThunk<
    ObserveSelectedDeviceResult,
    void,
    { state: ObserveSelectedDeviceThunkState }
>(
    `${DEVICE_MODULE_PREFIX}/observeSelectedDevice`,
    (_, { dispatch, getState, fulfillWithValue }) => {
        const devices = selectDevices(getState());

        const selectedDevice = selectSelectedDevice(getState());
        if (!selectedDevice)
            return fulfillWithValue({
                isDeviceChanged: false,
                isDeviceBecomingAcquired: false,
                isDeviceBecomingConnected: false,
            });

        // Device in `devices` may have been already updated via DEVICE.CHANGED action
        const deviceFromReducer = getSelectedDevice(selectedDevice, devices);
        if (!deviceFromReducer)
            return fulfillWithValue({
                isDeviceChanged: true,
                isDeviceBecomingAcquired: false,
                isDeviceBecomingConnected: false,
            });

        const isDeviceChanged = isChanged(selectedDevice, deviceFromReducer);
        if (isDeviceChanged) {
            dispatch(deviceActions.updateSelectedDevice(deviceFromReducer));
        }

        // The "Is becoming acquired/connect" logic lives here, because currently we only care about
        // that for the selected device updates.
        // TBD: maybe this would be cleaner in connectInitThunk – if we care about all devices?
        const deviceComparison = { prevDevice: selectedDevice, nextDevice: deviceFromReducer };
        const isDeviceBecomingAcquired = getIsDeviceBecomingAcquired(deviceComparison);
        const isDeviceBecomingConnected = getIsDeviceBecomingConnected(deviceComparison);

        return fulfillWithValue({
            isDeviceChanged,
            isDeviceBecomingAcquired,
            isDeviceBecomingConnected,
        });
    },
);

type InitDevicesThunkState = DeviceRootState;

export const initDevicesThunk = createThunk<void, void, { state: InitDevicesThunkState }>(
    `${DEVICE_MODULE_PREFIX}/initDevices`,
    (_, { dispatch, getState }) => {
        const devices = selectDevices(getState());

        const device = selectSelectedDevice(getState());

        if (!device && devices?.[0]) {
            dispatch(selectDeviceThunk({ device: sortDevices(devices)[0] }));
        }
    },
);

export type CreateImportedDeviceThunkState = DeviceRootState;

export const createImportedDeviceThunk = createThunk<
    void,
    undefined,
    {
        rejectValue: { error: 'already-created' };
        state: CreateImportedDeviceThunkState;
    }
>(`${DEVICE_MODULE_PREFIX}/createImportedDevice`, (_, { dispatch, getState, rejectWithValue }) => {
    if (selectDeviceById(getState(), PORTFOLIO_TRACKER_DEVICE_ID)) {
        return rejectWithValue({ error: 'already-created' });
    }

    dispatch(
        deviceActions.createDeviceInstance({
            device: portfolioTrackerDevice,
        }),
    );

    const selectedDevice = selectSelectedDevice(getState());

    if (selectedDevice === undefined) {
        dispatch(selectDeviceThunk({ device: portfolioTrackerDevice }));
    }
});

type ConfirmAddressOnDeviceThunk = {
    accountKey: AccountKey;
    addressPath: string;
    chunkify: boolean;
    showOnTrezor?: boolean;
};

export type ConfirmAddressOnDeviceThunkState = AccountsRootState & DeviceRootState;

export const confirmAddressOnDeviceThunk = createThunk<
    ConnectResponse<Address | CardanoAddress>,
    ConfirmAddressOnDeviceThunk,
    { state: ConfirmAddressOnDeviceThunkState }
>(
    `${DEVICE_MODULE_PREFIX}/confirmAddressOnDeviceThunk`,
    async (
        { accountKey, addressPath, chunkify, showOnTrezor = true },
        { getState },
    ): Promise<ConnectResponse<Address | CardanoAddress>> => {
        const device = selectSelectedDevice(getState());
        const account = selectAccountByKey(getState(), accountKey);

        if (!device || !account)
            return {
                success: false,
                error: {
                    message: 'Device or account does not exist.',
                    code: 'Failure_UnknownCode',
                },
            };

        return await getAddressForNetworkType({
            device,
            networkType: account.networkType,
            path: addressPath,
            unlockPath: account.unlockPath,
            coin: account.symbol,
            chunkify,
            showOnTrezor,
            cardano: {
                addressParameters: getAddressParameters(account, addressPath),
                protocolMagic: getProtocolMagic(account.symbol),
                networkId: getNetworkId(),
                derivationType: getDerivationType(account.accountType),
            },
        });
    },
);

type DeviceConnectThunkEventType = typeof DEVICE.CONNECT | typeof DEVICE.CONNECT_UNACQUIRED;

type DeviceConnectThunkParams = {
    type: DeviceConnectThunkEventType;
    device: Device;
};

export type DeviceConnectThunkState = FirmwareRootState & DeviceRootState;

export type DeviceConnectThunkDeps = WithServices<AnalyticsDep & GetTradedAccountKeysDep>;

export const deviceConnectThunk = createThunk<
    void,
    DeviceConnectThunkParams,
    { state: DeviceConnectThunkState; extra: DeviceConnectThunkDeps }
>(`${DEVICE_MODULE_PREFIX}/deviceConnectThunk`, ({ type, device }, { dispatch, getState }) => {
    // TODO (THP phase): Using selectIsFirmwareInstallationRunning = (hidden) circular dependency.
    const isFwInstallation = selectIsFirmwareInstallationRunning(getState());
    switch (type) {
        case DEVICE.CONNECT:
            dispatch(deviceActions.connectDevice({ device }));
            dispatch(selectNewlyConnectedDeviceThunk({ device }));
            break;
        case DEVICE.CONNECT_UNACQUIRED:
            dispatch(deviceActions.connectUnacquiredDevice({ device }));
            if (getIsThpDevice(device) && !isFwInstallation) {
                // This needs to be re-selected to convert Device to TrezorDevice.
                const requestedDevice = selectDevices(getState()).find(d => d.path === device.path);
                dispatch(acquireDeviceThunk({ requestedDevice }));
            }
            dispatch(selectNewlyConnectedDeviceThunk({ device }));
            break;
        default:
            exhaustive(type);
    }
});

type SetDeviceAutoEjectThunkParams = {
    shouldEnable: boolean;
};

export type SetDeviceAutoEjectThunkState = DeviceRootState & WalletSettingsRootState;

export const setDeviceAutoEjectThunk = createThunk<
    void,
    SetDeviceAutoEjectThunkParams,
    { state: SetDeviceAutoEjectThunkState }
>(`${DEVICE_MODULE_PREFIX}/setDeviceAutoEjectThunk`, ({ shouldEnable }, { dispatch, getState }) => {
    const isEnabled = selectIsDeviceAutoEjectEnabled(getState());

    if (isEnabled === shouldEnable) {
        return;
    }

    dispatch(setAutoEjectEnabled(shouldEnable));

    const physicalDeviceWallets = selectPhysicalDeviceWallets(getState());
    physicalDeviceWallets.forEach(wallet => {
        const shouldRemember = shouldDeviceBeRemembered({
            isAutoEjectEnabled: shouldEnable,
            device: wallet,
        });

        if (wallet.remember === shouldRemember) {
            return;
        }

        dispatch(
            deviceActions.setRememberDevice({
                device: wallet,
                remember: shouldRemember,
            }),
        );

        if (shouldEnable && !wallet.connected) {
            dispatch(forgetDisconnectedDevicesThunk({ device: wallet, forceForget: true }));
        }
    });
});

type ToggleAutoEjectThunkState = SetDeviceAutoEjectThunkState;

export const toggleAutoEjectThunk = createThunk<
    unknown,
    void,
    { state: ToggleAutoEjectThunkState }
>(`${DEVICE_MODULE_PREFIX}/toggleAutoEjectThunk`, (_, { dispatch, getState }) =>
    dispatch(
        setDeviceAutoEjectThunk({
            shouldEnable: !selectIsDeviceAutoEjectEnabled(getState()),
        }),
    ),
);

type ForgetDevicePersistentDataThunkParams = {
    deviceId: TrezorDevice['id'];
    isOsUnpairingFinished?: boolean;
    skipToggleModalConnection?: boolean;
    skipDisconnect?: boolean;
};

/**
 * This thunk is the central place to remove all persistent data related to a device_id.
 * This includes wallets, `persistentDeviceData`, Bluetooth, THP.
 * But not wallets, see `forgetDevice` (ejecting wallets & forgetting the rest are separate features).
 */
export type ForgetDevicePersistentDataThunkState = DeviceRootState &
    PersistentDeviceDataRootState &
    WithBluetoothState<BluetoothDeviceCommon>;

export type ForgetDevicePersistentDataThunkDeps = {
    thunks: ForgetBluetoothDeviceDep;
};

export const forgetDevicePersistentDataThunk = createThunk<
    void,
    ForgetDevicePersistentDataThunkParams,
    {
        state: ForgetDevicePersistentDataThunkState;
        extra: ForgetDevicePersistentDataThunkDeps;
    }
>(
    `${DEVICE_MODULE_PREFIX}/forgetSingleDevicePersistentDataThunk`,
    async (
        { deviceId, skipToggleModalConnection, isOsUnpairingFinished, skipDisconnect },
        { dispatch, extra, getState },
    ) => {
        if (!deviceId) return;

        const device = selectDeviceById(getState(), deviceId);
        const matchingDevice = selectPersistentDeviceDataById(getState(), deviceId);

        dispatch(persistentDeviceDataActions.forgetDevicePersistentData({ deviceId }));

        const bluetoothDescriptor = matchingDevice?.descriptors.find(
            descriptor => descriptor.apiType === 'bluetooth',
        );
        const bluetoothId = bluetoothDescriptor?.id
            ? asBluetoothDeviceId(bluetoothDescriptor.id)
            : undefined;

        // Also check for a known BT device by trezor device ID, in case no bluetooth descriptor was persisted.
        const knownBtDevice = selectKnownDeviceByDeviceId(getState(), deviceId);
        const btIdToRemove =
            bluetoothId ?? (knownBtDevice ? asBluetoothDeviceId(knownBtDevice.id) : undefined);

        if (btIdToRemove !== undefined) {
            dispatch(bluetoothActions.removeKnownDeviceAction({ id: btIdToRemove }));
            // try to remove OS-level Bluetooth bonds, if supported by the platform
            await dispatch(
                extra.thunks.forgetBluetoothDevice({
                    bluetoothId: btIdToRemove,
                    skipToggleModalConnection,
                    isOsUnpairingFinished,
                    skipDisconnect,
                }),
            );
        }
        const credentials = matchingDevice?.thp?.credentials;
        if (credentials !== undefined) {
            await dispatch(removeThpCredentialsThunk({ device, credentials })).unwrap();
        }
    },
);

export type ForgetDeviceThunkParams = {
    isOsUnpairingFinished?: boolean;
    skipToggleModalConnection?: boolean;
    skipDisconnect?: boolean;
    deviceId?: TrezorDevice['id'];
};

export type ForgetDeviceThunkState = ForgetDevicePersistentDataThunkState;

export type ForgetDeviceThunkDeps = {
    thunks: ForgetBluetoothDeviceDep;
};

export const forgetDeviceThunk = createThunk<
    void,
    ForgetDeviceThunkParams | undefined,
    {
        state: ForgetDeviceThunkState;
        extra: ForgetDeviceThunkDeps;
    }
>(
    `${DEVICE_MODULE_PREFIX}/forgetDevice`,
    async (
        { skipToggleModalConnection, isOsUnpairingFinished, skipDisconnect, deviceId } = {},
        { dispatch, getState },
    ) => {
        const devices = selectDevices(getState());

        // The given device may already be gone from `devices`, e.g. after it disconnected. Its
        // persistent data is still forgotten, but never the selected device in its place.
        const device = deviceId
            ? devices.find(candidateDevice => candidateDevice.id === deviceId)
            : selectSelectedDevice(getState());
        const deviceInstances = device ? getDeviceInstances(device, devices) : [];

        await dispatch(
            forgetDevicePersistentDataThunk({
                deviceId: deviceId ?? device?.id,
                skipToggleModalConnection,
                isOsUnpairingFinished,
                skipDisconnect,
            }),
        );

        deviceInstances.forEach(instance => {
            dispatch(deviceActions.forgetDevice({ device: instance }));
        });
    },
);

/**
 * Handles the necessary cleanup after a device has been wiped.
 * This includes forgetting old/new device instances, clearing persistent data,
 * showing a success toast, and requesting a reconnect.
 */
type HandlePostWipeCleanupThunkParams = {
    deviceId: TrezorDevice['id'];
    // the entries of the wiped device as they were before the wipe
    wipedDevices: TrezorDevice[];
};

type HandlePostWipeCleanupThunkState = ForgetDevicePersistentDataThunkState;

type HandlePostWipeCleanupThunkDeps = {
    actions: OpenModalDep;
    thunks: ForgetBluetoothDeviceDep;
};

const handlePostWipeCleanupThunk = createThunk<
    void,
    HandlePostWipeCleanupThunkParams,
    {
        state: HandlePostWipeCleanupThunkState;
        extra: HandlePostWipeCleanupThunkDeps;
    }
>(
    `${DEVICE_MODULE_PREFIX}/handlePostWipeCleanup`,
    async ({ deviceId, wipedDevices }, { dispatch, getState, extra }) => {
        // Wiping a device triggers device.id change, and this change is propagated to device reducer via @trezor/connect DEVICE.CHANGE event.
        // Accounts data are related to the old device.id; to properly clear reducers and indexed db,
        // we need to retrieve device objects BEFORE and AFTER the wipe process.
        // And call SUITE.FORGET_DEVICE on ALL devices (with old and new device.id)
        // An entry keeps its key when its device.id changes. The selected device may be another one by now.
        const wipedKeys = wipedDevices.map(({ key }) => key);
        const devicesAfterWipe = selectDevices(getState()).filter(d => wipedKeys.includes(d.key));

        [...wipedDevices, ...devicesAfterWipe]
            .filter(d => d.id)
            .forEach(d => {
                dispatch(deviceActions.forgetDevice({ device: d }));
            });

        // Wiping a device changes bluetoothId and THP static key, so wipe BT known device & THP credentials
        // (and persistent device data as well, because device.id changed).
        await dispatch(forgetDevicePersistentDataThunk({ deviceId }));

        dispatch(extra.actions.openModal({ type: 'wipe-device-success' }));

        // Special case with webusb: Device after wipe changes device_id. With webusb transport, device_id is used as a path
        // and thus as a descriptor for webusb. So, after the device is wiped, in the transport layer, the device is still paired
        // through the old descriptor, but suite already works with a new one. It kinda works, but only until we try a new call,
        // typically resetDevice when in onboarding - we get a device-disconnected error.
        //
        // Edit 1: disconnecting the device wiped from bootloader mode is also necessary.
        // Edit 2: encountered libusb error with bridge 2.0.27. So let's enforce disconnecting for all devices.
        //
        // The request applies to the selected device, which may not be the wiped one.
        const selectedDevice = selectSelectedDevice(getState());
        if (selectedDevice && wipedKeys.includes(selectedDevice.key)) {
            dispatch(deviceActions.requestDeviceReconnect());
        }
    },
);

type DeviceWipedFromDeviceThunkParams = {
    deviceId: string;
};

type DeviceWipedFromDeviceThunkState = ForgetDevicePersistentDataThunkState;

type DeviceWipedFromDeviceThunkDeps = {
    thunks: ForgetBluetoothDeviceDep;
    actions: OpenModalDep;
};

export const deviceWipedFromDeviceThunk = createThunk<
    void,
    DeviceWipedFromDeviceThunkParams,
    {
        state: DeviceWipedFromDeviceThunkState;
        extra: DeviceWipedFromDeviceThunkDeps;
    }
>(`${DEVICE_MODULE_PREFIX}/deviceWipedFromDeviceThunk`, ({ deviceId }, { dispatch, getState }) => {
    // collect devices with old "device.id" to be removed (see description below)
    const wipedDevices = selectDevices(getState()).filter(d => d.id === deviceId);

    // Successful wipe happened on the device itself, so we just run the cleanup.
    dispatch(handlePostWipeCleanupThunk({ deviceId, wipedDevices }));
});

type WipeDeviceThunkState = ForgetDevicePersistentDataThunkState;

type WipeDeviceThunkDeps = {
    thunks: ForgetBluetoothDeviceDep;
    actions: OpenModalDep;
};

export const wipeDeviceThunk = createThunk<
    void,
    void,
    {
        state: WipeDeviceThunkState;
        extra: WipeDeviceThunkDeps;
        rejectValue: string;
    }
>(`${DEVICE_MODULE_PREFIX}/wipeDevice`, async (_, { dispatch, getState, rejectWithValue }) => {
    const device = selectSelectedDevice(getState());
    if (!device) return;

    const devices = selectDevices(getState());
    // collect devices with old "device.id" to be removed (see description below)
    const deviceInstances = getDeviceInstances(device, devices);

    const result = await TrezorConnect.wipeDevice({
        device: { path: device.path },
    });

    if (
        result.success ||
        // This is an expected success for Bluetooth-connected devices
        (device.descriptor.apiType === 'bluetooth' && result.error.code === 'Device_Disconnected')
    ) {
        // The wipe was successful, now run the shared cleanup logic.
        // We pass the original `device` object to the cleanup thunk.
        dispatch(
            handlePostWipeCleanupThunk({
                deviceId: device.id,
                // A device wiped in bootloader mode has no id and no instances, only its own entry.
                wipedDevices: deviceInstances.length > 0 ? deviceInstances : [device],
            }),
        );
    } else {
        dispatch(notificationsActions.addToast({ type: 'error', error: result.error.message }));

        return rejectWithValue(result.error.message);
    }
});

const getDeviceTutorialResult = (
    response: Awaited<ReturnType<typeof TrezorConnect.showDeviceTutorial>>,
): DeviceTutorialResult => {
    if (response.success) return 'completed';

    if (
        response.error.code === 'Method_Cancel' ||
        response.error.code === 'Failure_ActionCancelled'
    ) {
        return 'cancelled';
    }

    return 'failed';
};

type ShowDeviceTutorialThunkParams = {
    source: DeviceTutorialSource;
};

export type ShowDeviceTutorialThunkState = DeviceRootState;

export type ShowDeviceTutorialThunkDeps = WithServices<AnalyticsDep>;

export const showDeviceTutorialThunk = createThunk<
    DeviceTutorialResult | undefined,
    ShowDeviceTutorialThunkParams,
    { state: ShowDeviceTutorialThunkState; extra: ShowDeviceTutorialThunkDeps }
>(
    `${DEVICE_MODULE_PREFIX}/showDeviceTutorial`,
    async ({ source }, { dispatch, getState, extra }) => {
        const device = selectSelectedDevice(getState());
        if (!device) return;

        const response = await TrezorConnect.showDeviceTutorial({
            device: { path: device.path },
        });
        const result = getDeviceTutorialResult(response);

        if (!response.success && result === 'failed') {
            dispatch(
                notificationsActions.addToast({ type: 'error', error: response.error.message }),
            );
        }

        extra.services.analytics.report({
            type: events.deviceLaunchTutorialEvent.name,
            payload: { source, result },
        });

        return result;
    },
);
