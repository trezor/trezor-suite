import { A, pipe } from '@mobily/ts-belt';

import { LANGUAGES, type Locale } from '@suite-common/locale';
import {
    type BackupType,
    type DeviceKey,
    type TrezorDevice,
    type TrezorDeviceWithState,
} from '@suite-common/suite-types';
import {
    getDeviceInstances,
    getDeviceInstancesGroupedByDeviceId,
    getDeviceInternalModel,
    getDeviceModelWithFlagshipFallback,
    getFwUpdateVersion,
    getIsDeviceConnectedAndAuthorized,
    getIsDeviceConnectedViaBluetooth,
    getIsDeviceDescriptorApiTypeBluetooth,
    getIsDeviceInitialized,
    getIsDeviceRemembered,
    getIsThpDevice,
    getSortedDevicesWithoutInstances,
    getStatus,
} from '@suite-common/suite-utils';
import { type DeviceState, type DeviceUniquePath, type StaticSessionId } from '@trezor/connect';
import {
    DeviceModelInternal,
    type WalletDescriptor,
    getFirmwareRevision,
    getFirmwareVersion,
    getFirmwareVersionArray,
    hasBitcoinOnlyFirmware,
    parseStaticSessionId,
} from '@trezor/device-utils';
import { getSuiteVersion } from '@trezor/env-utils';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';
import { versionUtils } from '@trezor/utils';

import {
    DEVICE_LOW_BATTERY_PERCENTAGE_THRESHOLD,
    PORTFOLIO_TRACKER_DEVICE_ID,
} from './deviceConstants';
import { type DeviceRootState } from './deviceReducer';
import {
    getDeviceLabelOrName,
    getHasPassphraseEntryCapability,
    isTrezorDeviceWithState,
} from './deviceUtils';

const createMemoizedSelector = createWeakMapSelector.withTypes<DeviceRootState>();

export const selectDevices = (state: DeviceRootState) => state.device?.devices;

export const selectDevicesCount = (state: DeviceRootState) => selectDevices(state)?.length;

export const selectSelectedDevice = (state: DeviceRootState) => state.device.selectedDevice;

export const selectSelectedDeviceKey = (state: DeviceRootState) => selectSelectedDevice(state)?.key;

// Selectors of one device take its key instead of reading the selected device, because the
// selection can change while a component or flow still works with the device it started with.
export const selectDeviceByKey = (
    state: DeviceRootState,
    deviceKey: DeviceKey | undefined,
): TrezorDevice | undefined => {
    if (!deviceKey) return undefined;

    // `selectedDevice` is a copy that observeSelectedDeviceThunk syncs from `devices` after each
    // device action, so the two can differ for a moment. Callers passing the selected key read the
    // copy, as they did when these selectors read the selected device.
    const selectedDevice = selectSelectedDevice(state);
    if (selectedDevice?.key === deviceKey) return selectedDevice;

    return selectDevices(state).find(device => device.key === deviceKey);
};

export const selectIsAnyDeviceSelected = createMemoizedSelector(
    [selectSelectedDevice],
    device => !!device,
);

// Use in tests only! See deviceReducer for the property definition.
export const selectSimulatedEntropyCheckFail = (state: DeviceRootState) =>
    state.device.simulatedEntropyCheckFail;

export const selectIsDeviceUnlocked = createMemoizedSelector(
    [selectDeviceByKey],
    device => !!device?.features?.unlocked,
);

const selectDeviceType = createMemoizedSelector([selectDeviceByKey], device => device?.type);

export const selectDevicePath = createMemoizedSelector([selectDeviceByKey], device => device?.path);

const selectDeviceFeatures = createMemoizedSelector(
    [selectDeviceByKey],
    device => device?.features,
);

const selectDeviceCapabilities = createMemoizedSelector(
    [selectDeviceFeatures],
    features => features?.capabilities,
);

export const selectIsDeviceLanguageConfigurable = createMemoizedSelector(
    [selectDeviceCapabilities],
    capabilities => !!capabilities?.includes('Capability_Translations'),
);

export const selectIsBluetoothSupportedByDevice = createMemoizedSelector(
    [selectDeviceCapabilities],
    capabilities => !!capabilities?.includes('Capability_BLE'),
);

export const selectIsDeviceApiTypeBluetooth = createMemoizedSelector(
    [selectDeviceByKey],
    device => !!device && getIsDeviceDescriptorApiTypeBluetooth(device),
);

export const selectIsDeviceProtectedByPin = createMemoizedSelector(
    [selectDeviceFeatures],
    features => !!features?.pin_protection,
);

export const selectIsDeviceProtectedByPassphrase = createMemoizedSelector(
    [selectDeviceFeatures],
    features => !!features?.passphrase_protection,
);

export const selectIsDeviceProtectedByWipeCode = createMemoizedSelector(
    [selectDeviceFeatures],
    features => !!features?.wipe_code_protection,
);

export const selectIsDeviceBackedUp = createMemoizedSelector(
    [selectDeviceFeatures],
    features => features?.backup_availability !== 'Required' && !features?.unfinished_backup,
);

export const selectIsDeviceBackupRequired = createMemoizedSelector(
    [selectDeviceFeatures],
    features => features?.backup_availability === 'Required',
);

export const selectIsDeviceBackupUnfinished = createMemoizedSelector(
    [selectDeviceFeatures],
    features => features?.unfinished_backup === true,
);

export const selectDeviceLanguage = createMemoizedSelector(
    [selectDeviceFeatures],
    features => (features?.language as Locale) ?? null,
);

const selectAvailableDeviceTranslations = createMemoizedSelector(
    [selectDeviceByKey],
    device => device?.availableTranslations ?? {},
);

export const selectSupportedDeviceLanguages = createMemoizedSelector(
    [selectAvailableDeviceTranslations],
    availableDeviceTranslations => {
        const supportedDeviceLanguages = Object.entries(LANGUAGES)
            .filter(([code]) => availableDeviceTranslations[code])
            .map(([code, { icon, name }]) => ({
                value: code as Locale,
                icon,
                label: name,
                isBeta: availableDeviceTranslations[code]?.status === 'beta',
            }))
            .sort((a, b) => a.label.localeCompare(b.label));

        const { icon, name } = LANGUAGES['en-US'];
        supportedDeviceLanguages.unshift({
            value: 'en-US',
            icon,
            label: name,
            isBeta: false,
        });

        return supportedDeviceLanguages;
    },
);

// A button request belongs to a physical device, which all of its wallets share by path. There is
// no selected device fallback, so each flow names the device it runs on.
export const selectDeviceButtonRequestsByPath = (
    state: DeviceRootState,
    path: DeviceUniquePath | undefined,
) => returnStableArrayIfEmpty(path ? state.device.buttonRequestsByPath[path] : undefined);

export const selectDeviceButtonRequestsCodes = createMemoizedSelector(
    [selectDeviceButtonRequestsByPath],
    buttonRequests =>
        pipe(
            buttonRequests.map(r => r.code),
            returnStableArrayIfEmpty,
        ),
);

const selectDeviceMode = createMemoizedSelector(
    [selectDeviceByKey],
    device => device?.mode ?? null,
);

export const selectIsUnacquiredDevice = createMemoizedSelector(
    [selectDeviceType],
    deviceType => deviceType === 'unacquired',
);

export const selectIsDeviceInBootloader = createMemoizedSelector(
    [selectDeviceMode],
    mode => mode === 'bootloader',
);

export const selectIsDeviceInitialized = createMemoizedSelector(
    [selectDeviceFeatures, selectDeviceMode],
    (features, mode) => getIsDeviceInitialized({ deviceMode: mode, deviceFeatures: features }),
);

export const selectIsDeviceConnected = createMemoizedSelector(
    [selectDeviceByKey],
    device => !!device?.connected,
);

export const selectIsDeviceConnectedViaBluetooth = createMemoizedSelector(
    [selectDeviceByKey],
    device => getIsDeviceConnectedViaBluetooth(device),
);

export const selectIsThpDevice = createMemoizedSelector(
    [selectDeviceByKey],
    device => device && getIsThpDevice(device),
);

export const selectIsDeviceConnectedViaBluetoothLowOnBattery = createMemoizedSelector(
    [selectIsDeviceConnectedViaBluetooth, selectDeviceFeatures],
    (isDeviceConnectedViaBluetooth, features) => {
        const { usb_connected, wireless_connected, soc } = features || {};

        // If not connected via Bluetooth, then there is no low battery.
        if (!isDeviceConnectedViaBluetooth) {
            return false;
        }

        // If it is connected via USB or wireless charger, we assume it's charging/fine,
        if (usb_connected || wireless_connected) {
            return false;
        }

        const isBatteryDataValid = typeof soc === 'number';

        if (!isBatteryDataValid) {
            // If we cannot read battery status, we assume the worst.
            return true;
        }

        return soc < DEVICE_LOW_BATTERY_PERCENTAGE_THRESHOLD;
    },
);

export const selectIsConnectedDeviceUninitialized = createMemoizedSelector(
    [selectDeviceByKey, selectIsDeviceInitialized],
    (device, isDeviceInitialized) => device && !isDeviceInitialized,
);

const selectDeviceState = createMemoizedSelector([selectDeviceByKey], device => device?.state);

export const selectIsDeviceAuthorized = createMemoizedSelector(
    [selectDeviceState],
    deviceState => !!deviceState,
);

export const selectIsDeviceConnectedAndAuthorized = createMemoizedSelector(
    [selectDeviceState, selectDeviceFeatures],
    (deviceState, deviceFeatures) =>
        getIsDeviceConnectedAndAuthorized({ deviceFeatures, deviceState }),
);

export const selectDeviceInternalModel = createMemoizedSelector(
    [selectDeviceByKey],
    device => device?.features?.internal_model,
);

// Selectors with parameters should use WeakMap memoization
export const selectDeviceByState = createMemoizedSelector(
    [selectDevices, (_state, deviceState: DeviceState | undefined) => deviceState],
    (devices, deviceState) =>
        deviceState
            ? devices.find(d => d.state?.staticSessionId === deviceState.staticSessionId)
            : undefined,
);

export const selectDeviceByStaticSessionId = createMemoizedSelector(
    [selectDevices, (_state, staticSessionId: StaticSessionId) => staticSessionId],
    (devices, staticSessionId) =>
        devices.find(
            (d): d is TrezorDeviceWithState =>
                isTrezorDeviceWithState(d) && d.state?.staticSessionId === staticSessionId,
        ),
);

// The key of the device entry of a wallet, for callers that hold an account or a wallet
// (`account.deviceState`) and read that device with the selectors that take a key.
export const selectDeviceKeyByStaticSessionId = (
    state: DeviceRootState,
    staticSessionId: StaticSessionId | undefined,
): DeviceKey | undefined =>
    staticSessionId ? selectDeviceByStaticSessionId(state, staticSessionId)?.key : undefined;

// The key of the device entry at `path`, for callers that follow a Connect call or request, which
// names its device by path. The wallets of one device share its path: the selected wallet wins,
// so such a caller reads the same entry as the selection whenever both are one device.
export const selectDeviceKeyByPath = (
    state: DeviceRootState,
    path: DeviceUniquePath | undefined,
): DeviceKey | undefined => {
    if (!path) return undefined;

    const selectedDevice = selectSelectedDevice(state);
    if (selectedDevice?.path === path) return selectedDevice.key;

    return selectDevices(state).find(device => device.path === path)?.key;
};

export const selectDeviceUnavailableCapabilities = createMemoizedSelector(
    [selectDeviceByKey],
    device => device?.unavailableCapabilities,
);

export const selectIsDeviceEntropyCheckSupported = createMemoizedSelector(
    [selectDeviceUnavailableCapabilities],
    unavailableCapabilities => !!unavailableCapabilities && !unavailableCapabilities.entropyCheck,
);

export const selectHasDevicePassphraseEntryCapability = createMemoizedSelector(
    [selectDeviceByKey],
    getHasPassphraseEntryCapability,
);

export const selectDeviceStatus = createMemoizedSelector(
    [selectDeviceByKey],
    device => device && getStatus(device),
);

export const selectIsDeviceThpLocked = createMemoizedSelector(
    [selectDeviceStatus],
    deviceStatus => deviceStatus === 'device-thp-locked',
);

export const selectDeviceById = createMemoizedSelector(
    [state => state.device.devices, (_state, deviceId: TrezorDevice['id']) => deviceId],
    (devices, deviceId) => devices.find(device => device.id === deviceId),
);

export const selectIsFirmwareAuthenticityCheckDismissed = createMemoizedSelector(
    [
        (_state, deviceId: TrezorDevice['id']) => deviceId,
        state => state.device.dismissedSecurityChecks?.firmwareAuthenticity,
    ],
    (deviceId, dismissedChecks) => !!(deviceId && dismissedChecks?.includes(deviceId)),
);

export const selectIsDiscoveryEntropyCheckDismissed = createMemoizedSelector(
    [
        (_state, deviceId: TrezorDevice['id']) => deviceId,
        state => state.device.dismissedSecurityChecks?.discoveryEntropy,
    ],
    (deviceId, dismissedChecks) => !!(deviceId && dismissedChecks?.includes(deviceId)),
);

export const selectWasFwHashCheckOtherErrorLastTime = createMemoizedSelector(
    [state => state.device.lastConnectedAuthenticityChecks, selectIsDeviceConnected],
    (lastConnectedAuthenticityChecks, isDeviceConnected) => {
        if (!isDeviceConnected) return false;
        const lastHashCheck = lastConnectedAuthenticityChecks?.firmwareHash;

        return lastHashCheck && !lastHashCheck.success && lastHashCheck.error === 'other-error';
    },
);

export const selectIsPortfolioTrackerDevice = createMemoizedSelector(
    [selectDeviceByKey],
    device => device?.id === PORTFOLIO_TRACKER_DEVICE_ID,
);

export const selectDeviceLabel = createMemoizedSelector(
    [selectDeviceByKey],
    device => device?.features?.label,
);

export const selectDeviceName = createMemoizedSelector([selectDeviceByKey], device => device?.name);

export const selectDeviceLabelOrNameById = createMemoizedSelector(
    [selectDeviceById],
    getDeviceLabelOrName,
);

export const selectSelectedDeviceLabelOrName = createMemoizedSelector(
    [selectSelectedDevice],
    getDeviceLabelOrName,
);

export const selectDeviceId = createMemoizedSelector(
    [selectDeviceByKey],
    selectedDevice => selectedDevice?.id ?? null,
);

const findStandardWallet = (
    devices: TrezorDevice[],
    deviceId: TrezorDevice['id'],
): TrezorDeviceWithState | null =>
    devices.find(
        (instance): instance is TrezorDeviceWithState =>
            instance.id === deviceId &&
            instance.useEmptyPassphrase === true &&
            isTrezorDeviceWithState(instance),
    ) ?? null;

const getStandardWalletDescriptor = (
    standardWallet: TrezorDeviceWithState | null,
): WalletDescriptor | null =>
    standardWallet === null
        ? null
        : parseStaticSessionId(standardWallet.state.staticSessionId).walletDescriptor;

/**
 * Selects a discovered standard wallet session. Returns null if it doesn't exist, or exists without state.
 */
export const selectStandardWalletByDeviceId = createMemoizedSelector(
    [selectDevices, (_state, deviceId: string | undefined) => deviceId],
    findStandardWallet,
);

/**
 * Selects a discovered standard wallet session of the device. Returns null if it doesn't exist, or exists without state.
 */
export const selectStandardWallet = createMemoizedSelector(
    [selectDevices, selectDeviceId],
    findStandardWallet,
);

export const selectStandardWalletDescriptorByDeviceId = createMemoizedSelector(
    [selectStandardWalletByDeviceId],
    getStandardWalletDescriptor,
);

export const selectStandardWalletDescriptor = createMemoizedSelector(
    [selectStandardWallet],
    getStandardWalletDescriptor,
);

export const selectDeviceModelById = createMemoizedSelector(
    [state => state.device.devices, (_state, id: TrezorDevice['id']) => id],
    (devices, id) => {
        const device = devices.find(d => d.id === id);

        return device?.features?.internal_model ?? null;
    },
);

export const selectDeviceModel = createMemoizedSelector([selectDeviceByKey], selectedDevice =>
    selectedDevice ? getDeviceInternalModel(selectedDevice) : null,
);

export const selectDeviceModelWithFlagshipFallback = (
    state: DeviceRootState,
    deviceKey: DeviceKey | undefined,
): DeviceModelInternal => getDeviceModelWithFlagshipFallback(selectDeviceByKey(state, deviceKey));

export const selectFirmwareReleaseConfig = createMemoizedSelector(
    [selectDeviceByKey],
    device => device?.firmwareReleaseConfigInfo ?? null,
);

export const selectIsFirmwareUpgradable = createMemoizedSelector(
    [selectFirmwareReleaseConfig],
    deviceReleaseInfo => deviceReleaseInfo?.isNewer ?? false,
);

export const selectDeviceFirmwareVersion = createMemoizedSelector([selectDeviceByKey], device =>
    getFirmwareVersion(device),
);

export const selectDeviceFirmwareVersionArray = createMemoizedSelector(
    [selectDeviceByKey],
    device => getFirmwareVersionArray(device),
);

// Selects all wallets of all physical devices. See `selectPhysicalDevicesGrouppedById` for grouping by the same device.
export const selectPhysicalDeviceWallets = createMemoizedSelector([selectDevices], devices =>
    pipe(
        devices,
        A.filter(device => device.id !== PORTFOLIO_TRACKER_DEVICE_ID),
        returnStableArrayIfEmpty,
    ),
);

export const selectIsNoPhysicalDeviceConnected = createMemoizedSelector(
    [selectPhysicalDeviceWallets],
    devices => devices.every(device => !device.connected),
);

export const selectIsAnyPhysicalDeviceConnectedViaUsb = createMemoizedSelector(
    [selectPhysicalDeviceWallets],
    devices => devices.some(device => device.connected && device.descriptor.apiType === 'usb'),
);

export const selectHasOnlyPortfolioDevice = createMemoizedSelector(
    [selectDevices],
    devices => devices.length === 1 && devices[0]?.id === PORTFOLIO_TRACKER_DEVICE_ID,
);

export const selectHasDeviceFirmwareInstalled = createMemoizedSelector(
    [selectDeviceByKey],
    device => !!device && device.firmware !== 'none',
);

export const selectIsFirmwareUpdateRequired = createMemoizedSelector(
    [selectDeviceByKey],
    device => !!device && device.firmware === 'required',
);

export const selectIsDeviceRemembered = createMemoizedSelector(
    [selectDeviceByKey],
    getIsDeviceRemembered,
);

const selectRememberedStandardWallets = createMemoizedSelector(
    [selectPhysicalDeviceWallets],
    devices =>
        returnStableArrayIfEmpty(
            devices.filter(device => device.remember && device.useEmptyPassphrase === true),
        ),
);

export const selectRememberedStandardWalletsCount = createMemoizedSelector(
    [selectRememberedStandardWallets],
    wallets => wallets.length,
);

const selectRememberedHiddenWallets = createMemoizedSelector(
    [selectPhysicalDeviceWallets],
    devices =>
        returnStableArrayIfEmpty(
            devices.filter(device => device.remember && device.useEmptyPassphrase === false),
        ),
);

export const selectRememberedHiddenWalletsCount = createMemoizedSelector(
    [selectRememberedHiddenWallets],
    wallets => wallets.length,
);

export const selectIsDeviceInViewOnlyMode = createMemoizedSelector(
    [selectIsDeviceConnected, selectIsDeviceRemembered],
    (isDeviceConnected, isDeviceRemembered) => !isDeviceConnected && isDeviceRemembered,
);

export const selectIsDeviceUsingPassphrase = createMemoizedSelector(
    [selectIsDeviceProtectedByPassphrase, selectDeviceByKey],
    (isDeviceProtectedByPassphrase, device) => {
        const shouldTreatAsPassphraseProtected = (device?.instance ?? 1) > 1;

        return (
            (isDeviceProtectedByPassphrase && device?.useEmptyPassphrase === false) ||
            shouldTreatAsPassphraseProtected
        );
    },
);

// Selects all physical devices wallets grouped per device
export const selectPhysicalDevicesGrouppedById = createMemoizedSelector(
    [selectPhysicalDeviceWallets],
    devices => returnStableArrayIfEmpty(getDeviceInstancesGroupedByDeviceId(devices)),
);

export const selectDeviceStaticSessionId = createMemoizedSelector(
    [selectDeviceByKey],
    device => device?.state?.staticSessionId ?? null,
);

export const selectDeviceInstances = createMemoizedSelector(
    [selectDeviceByKey, selectDevices],
    (device, allDevices) => {
        if (!device) {
            return [];
        }

        return pipe(getDeviceInstances(device, allDevices), returnStableArrayIfEmpty);
    },
);

export const selectNumberOfDeviceInstances = createMemoizedSelector(
    [selectDeviceInstances],
    deviceInstances => deviceInstances.length,
);

export const selectInstacelessUnselectedDevices = createMemoizedSelector(
    [state => selectDeviceId(state, selectSelectedDeviceKey(state)), selectDevices],
    (deviceId, allDevices) =>
        pipe(getSortedDevicesWithoutInstances(allDevices, deviceId), returnStableArrayIfEmpty),
);

export const selectHasBitcoinOnlyFirmware = createMemoizedSelector([selectDeviceByKey], device =>
    hasBitcoinOnlyFirmware(device),
);

/**
 * Whether a newer firmware release exists and this version of Suite native supports it, regardless of its staged rollout.
 */
export const selectIsFirmwareUpdateAvailableInSuiteNative = createMemoizedSelector(
    [selectFirmwareReleaseConfig],
    firmwareReleaseConfig => {
        if (!firmwareReleaseConfig) return false;
        const { environment } = firmwareReleaseConfig.releaseConditions;
        const isValidSuiteNativeVersion = environment?.min_suite_native_version
            ? versionUtils.isNewerOrEqual(getSuiteVersion(), environment?.min_suite_native_version)
            : false;

        return firmwareReleaseConfig.isNewer && isValidSuiteNativeVersion;
    },
);

export const selectShouldOfferUpdateFirmware = createMemoizedSelector(
    [selectIsFirmwareUpdateAvailableInSuiteNative, selectFirmwareReleaseConfig],
    (isFirmwareUpdateAvailable, firmwareReleaseConfig) =>
        isFirmwareUpdateAvailable && !!firmwareReleaseConfig?.releaseConditions.shouldBeOffered,
);

export const selectDeviceUpdateFirmwareVersion = (
    state: DeviceRootState,
    deviceKey: DeviceKey | undefined,
) => {
    const device = selectDeviceByKey(state, deviceKey);

    return device ? getFwUpdateVersion(device) : null;
};

export const selectFirmwareChangelog = (
    state: DeviceRootState,
    deviceKey: DeviceKey | undefined,
) => {
    const device = selectDeviceByKey(state, deviceKey);

    return device?.firmwareReleaseConfigInfo?.release.changelog;
};

const selectDeviceUnitPackaging = createMemoizedSelector(
    [selectDeviceFeatures],
    features => features?.unit_packaging ?? 0,
);

const defaultBackupTypeMap: Record<DeviceModelInternal, BackupType> = {
    [DeviceModelInternal.UNKNOWN]: '12-words', // just to have something
    [DeviceModelInternal.T1B1]: '24-words',
    [DeviceModelInternal.T2T1]: '12-words',
    [DeviceModelInternal.T2B1]: 'shamir-single',
    [DeviceModelInternal.T3B1]: 'shamir-single',
    [DeviceModelInternal.T3T1]: 'shamir-single',
    [DeviceModelInternal.T3W1]: 'shamir-single',
};

export const selectDeviceDefaultBackupType = createMemoizedSelector(
    [selectDeviceModel, selectDeviceUnitPackaging],
    (deviceModel, deviceUnitPackaging) => {
        // Original package of Trezor Safe 3 has a card with just 12 words.
        if (deviceModel === DeviceModelInternal.T2B1 && deviceUnitPackaging === 0) {
            return '12-words';
        }

        return deviceModel ? defaultBackupTypeMap[deviceModel] : 'shamir-single';
    },
);

export const selectDeviceFirmwareRevision = createMemoizedSelector([selectDeviceByKey], device =>
    getFirmwareRevision(device),
);

export const selectIsDevicePinLocked = createMemoizedSelector(
    [selectDeviceByKey],
    selectedDevice => selectedDevice && getStatus(selectedDevice) === 'device-pin-locked',
);

export const selectAllDeviceStaticIds = createMemoizedSelector([selectDevices], devices =>
    devices.reduce<StaticSessionId[]>((acc, it) => {
        if (it.state?.staticSessionId !== undefined) {
            acc.push(it.state?.staticSessionId);
        }

        return acc;
    }, []),
);

export const selectIsReconnectRequested = createMemoizedSelector(
    [selectDeviceByKey],
    device => !!device?.reconnectRequested,
);
