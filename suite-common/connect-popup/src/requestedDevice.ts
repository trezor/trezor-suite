import { PORTFOLIO_TRACKER_DEVICE_ID, isSameWallet } from '@suite-common/device';
import { type TrezorDevice } from '@suite-common/suite-types';
import {
    type StaticSessionId,
    isStaticSessionId,
    parseStaticSessionId,
} from '@trezor/device-utils';

/**
 * The fields of a caller's `device` param which name a wallet. The others, such as
 * `state.sessionId`, are not passed on to Connect.
 */
export type RequestedDevice = {
    staticSessionId?: StaticSessionId;
    path?: string;
    instance?: number;
    useEmptyPassphrase?: boolean;
};

const isStaticSessionIdOfDevice = (staticSessionId: StaticSessionId, deviceId: string) =>
    parseStaticSessionId(staticSessionId).deviceId === deviceId;

const isAuthorizedWithId = ({ state }: TrezorDevice, staticSessionId: StaticSessionId) =>
    !!state?.staticSessionId && isSameWallet(state.staticSessionId, staticSessionId);

// Suite keeps a wallet under the id it was authorized with. Once its device has been wiped and
// recovered with the same seed, Connect names the wallet with the new device id, which only the
// device has in Suite. The same wallet on another device does not match.
const isWalletWithId = (device: TrezorDevice, staticSessionId: StaticSessionId) => {
    if (isAuthorizedWithId(device, staticSessionId)) return true;
    if (!device.id || !device.state?.staticSessionId) return false;

    return (
        isStaticSessionIdOfDevice(staticSessionId, device.id) &&
        parseStaticSessionId(device.state.staticSessionId).walletDescriptor ===
            parseStaticSessionId(staticSessionId).walletDescriptor
    );
};

// Each field parser returns undefined for a field which is not set and null for an invalid one.
type ParsedField<T> = T | null | undefined;

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const isUnset = (value: unknown): value is null | undefined =>
    value === undefined || value === null;

// Connect accepts the id on its own or in a state object, and rejects an id of another format.
const parseState = (state: unknown): ParsedField<StaticSessionId> => {
    if (isUnset(state)) return undefined;
    if (typeof state === 'string') return isStaticSessionId(state) ? state : null;
    if (!isPlainObject(state)) return null;
    if (isUnset(state.staticSessionId)) return undefined;

    return isStaticSessionId(state.staticSessionId) ? state.staticSessionId : null;
};

const parsePath = (path: unknown): ParsedField<string> => {
    if (isUnset(path)) return undefined;
    if (typeof path !== 'string') return null;

    // A remembered device which is not connected has an empty path.
    return path || undefined;
};

const parseInstance = (instance: unknown): ParsedField<number> => {
    if (isUnset(instance)) return undefined;

    return typeof instance === 'number' && Number.isInteger(instance) && instance >= 0
        ? instance
        : null;
};

const parseUseEmptyPassphrase = (useEmptyPassphrase: unknown): ParsedField<boolean> => {
    if (isUnset(useEmptyPassphrase)) return undefined;

    return typeof useEmptyPassphrase === 'boolean' ? useEmptyPassphrase : null;
};

/**
 * Reads the wallet the caller named in the `device` param. Undefined when it named none, null when
 * the param is not valid.
 */
export const parseRequestedDevice = (payload: unknown): ParsedField<RequestedDevice> => {
    if (!isPlainObject(payload) || isUnset(payload.device)) return undefined;
    if (!isPlainObject(payload.device)) return null;

    const staticSessionId = parseState(payload.device.state);
    const path = parsePath(payload.device.path);
    const instance = parseInstance(payload.device.instance);
    const useEmptyPassphrase = parseUseEmptyPassphrase(payload.device.useEmptyPassphrase);
    if (
        staticSessionId === null ||
        path === null ||
        instance === null ||
        useEmptyPassphrase === null
    ) {
        return null;
    }

    const isNamed = [staticSessionId, path, instance, useEmptyPassphrase].some(
        field => field !== undefined,
    );

    return isNamed ? { staticSessionId, path, instance, useEmptyPassphrase } : undefined;
};

/** Whether the caller named the wallet of the call, so that the user does not pick it. */
export const isDeviceRequested = (payload: unknown) => parseRequestedDevice(payload) !== undefined;

// A wallet Suite has authorized matches when every field the caller has set matches it.
const isRequestedWallet = (
    device: TrezorDevice,
    { staticSessionId, path, instance, useEmptyPassphrase }: RequestedDevice,
) => {
    if (useEmptyPassphrase !== undefined && device.useEmptyPassphrase !== useEmptyPassphrase) {
        return false;
    }

    // Connect finds a wallet named by its id whatever path and instance come with it, and the
    // instance in the id is the one of the host which made it.
    if (staticSessionId !== undefined) return isWalletWithId(device, staticSessionId);

    return (
        device.connected &&
        (path === undefined || device.path === path) &&
        (instance === undefined || (device.instance ?? 0) === instance)
    );
};

// Suite does not know the wallet of a device it has not authorized, so only the fields which
// describe the device can rule it out. The instance is the caller's own number for the wallet.
const isRequestedUnauthorizedDevice = (
    device: TrezorDevice,
    { staticSessionId, path, useEmptyPassphrase }: RequestedDevice,
) => {
    // Connect does not check the passphrase mode, and a device without passphrase protection has
    // no passphrase wallet.
    const deviceUseEmptyPassphrase =
        device.useEmptyPassphrase ??
        (device.features?.passphrase_protection === false ? true : undefined);

    return (
        device.connected &&
        // Connect finds a device named by the id whatever path comes with it. The path a caller got
        // in an earlier response is gone once Connect has started again, as for every Suite Web popup.
        (staticSessionId !== undefined
            ? !!device.id && isStaticSessionIdOfDevice(staticSessionId, device.id)
            : path === undefined || device.path === path) &&
        (useEmptyPassphrase === undefined ||
            deviceUseEmptyPassphrase === undefined ||
            deviceUseEmptyPassphrase === useEmptyPassphrase)
    );
};

// Suite has not read a connected device yet, e.g. one locked with its PIN, so only a device id it
// already has, or its path without a staticSessionId, can rule it out. Connect reads the device when
// the call runs.
const isRequestedUnreadDevice = (
    device: TrezorDevice,
    { staticSessionId, path }: RequestedDevice,
) =>
    device.connected &&
    (staticSessionId !== undefined
        ? !device.id || isStaticSessionIdOfDevice(staticSessionId, device.id)
        : path === undefined || device.path === path);

/**
 * Finds the wallets in Suite which match the one the caller has named. Wallets Suite has authorized
 * win. Only when none matches, they are connected devices whose wallet Suite has not authorized yet,
 * as in a Suite Web popup, which runs no discovery, and only then connected devices Suite has not
 * read yet. Connect then verifies the wallet, see `getConnectDevice`.
 */
export const findRequestedDevices = (devices: TrezorDevice[], requestedDevice: RequestedDevice) => {
    const filterDevices = (isMatch: (device: TrezorDevice) => boolean) =>
        devices.filter(device => device.id !== PORTFOLIO_TRACKER_DEVICE_ID && isMatch(device));
    const isAuthorized = (device: TrezorDevice) => !!device.state?.staticSessionId;
    const authorizedDevices = filterDevices(
        device =>
            !!device.features && isAuthorized(device) && isRequestedWallet(device, requestedDevice),
    );
    const { staticSessionId } = requestedDevice;
    // A wiped and recovered device can have the wallet twice, authorized before and after the wipe.
    const devicesWithExactId =
        staticSessionId === undefined
            ? []
            : authorizedDevices.filter(device => isAuthorizedWithId(device, staticSessionId));
    if (devicesWithExactId.length) return devicesWithExactId;
    if (authorizedDevices.length) return authorizedDevices;

    const unauthorizedDevices = filterDevices(
        device =>
            !!device.features &&
            !isAuthorized(device) &&
            isRequestedUnauthorizedDevice(device, requestedDevice),
    );
    if (unauthorizedDevices.length) return unauthorizedDevices;

    return filterDevices(
        device => !device.features && isRequestedUnreadDevice(device, requestedDevice),
    );
};

/** The one wallet in Suite the caller has named. Undefined when there is none, or several. */
export const findRequestedDevice = (devices: TrezorDevice[], requestedDevice: RequestedDevice) => {
    const [device, ...otherDevices] = findRequestedDevices(devices, requestedDevice);

    return otherDevices.length ? undefined : device;
};

/**
 * Whether the wallet the caller has named may still turn up: the device of the wallet is not
 * connected, or Suite has not read a connected device yet, e.g. one locked with its PIN.
 */
export const canRequestedDeviceTurnUp = (
    devices: TrezorDevice[],
    { staticSessionId }: RequestedDevice,
) => {
    const connectedDevices = devices.filter(
        device => device.connected && device.id !== PORTFOLIO_TRACKER_DEVICE_ID,
    );
    if (connectedDevices.some(device => !device.features)) return true;

    // A wallet named by its id can turn up only on the device of that id, others on any device.
    return staticSessionId === undefined
        ? !connectedDevices.length
        : !connectedDevices.some(
              device => !!device.id && isStaticSessionIdOfDevice(staticSessionId, device.id),
          );
};

/**
 * Whether the wallet Suite knows for a device does not contradict the one the caller has named.
 * Suite authorizes a device in place, under the same key, so a call bound to a device before Suite
 * knew its wallet can find another wallet there later.
 */
export const isRequestedWalletOrUnknown = (
    device: TrezorDevice,
    requestedDevice: RequestedDevice | null | undefined,
) => {
    if (!requestedDevice || !device.state?.staticSessionId) return true;

    const { staticSessionId, useEmptyPassphrase } = requestedDevice;

    return (
        (staticSessionId === undefined || isWalletWithId(device, staticSessionId)) &&
        (useEmptyPassphrase === undefined || device.useEmptyPassphrase === useEmptyPassphrase)
    );
};

/**
 * The wallet of the call as Connect takes it. Suite has not authorized the wallet of a device it
 * has found for a caller who named one, so the caller's id and passphrase mode name it, and Connect
 * verifies that the device unlocks that wallet. The id of a device Suite has not read is not known.
 */
export const getConnectDevice = (
    { id, path, instance, state, useEmptyPassphrase }: TrezorDevice,
    requestedDevice: RequestedDevice | null | undefined,
) => {
    if (state?.staticSessionId || !requestedDevice) {
        return { path, instance, state, useEmptyPassphrase };
    }

    const { staticSessionId } = requestedDevice;

    return {
        path,
        instance,
        state:
            staticSessionId !== undefined && (!id || isStaticSessionIdOfDevice(staticSessionId, id))
                ? { staticSessionId }
                : state,
        useEmptyPassphrase: useEmptyPassphrase ?? requestedDevice.useEmptyPassphrase,
    };
};
