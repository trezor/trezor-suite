import {
    PORTFOLIO_TRACKER_DEVICE_ID,
    isSameWallet,
    isStaticSessionIdOfDevice,
} from '@suite-common/device';
import { type TrezorDevice } from '@suite-common/suite-types';

/**
 * The fields of a caller's `device` param which name a wallet. The others, such as
 * `state.sessionId`, are not passed on to Connect.
 */
export type RequestedDevice = {
    staticSessionId?: string;
    path?: string;
    instance?: number;
    useEmptyPassphrase?: boolean;
};

// Each field parser returns undefined for a field which is not set and null for an invalid one.
type ParsedField<T> = T | null | undefined;

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const isUnset = (value: unknown): value is null | undefined =>
    value === undefined || value === null;

// Connect accepts the id on its own or in a state object.
const parseStaticSessionId = (state: unknown): ParsedField<string> => {
    if (isUnset(state)) return undefined;
    if (typeof state === 'string') return state;
    if (!isPlainObject(state)) return null;
    if (isUnset(state.staticSessionId)) return undefined;

    return typeof state.staticSessionId === 'string' ? state.staticSessionId : null;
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

    const staticSessionId = parseStaticSessionId(payload.device.state);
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
    if (staticSessionId !== undefined) {
        return (
            !!device.state?.staticSessionId &&
            isSameWallet(device.state.staticSessionId, staticSessionId)
        );
    }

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
        (path === undefined || device.path === path) &&
        (staticSessionId === undefined ||
            (!!device.id && isStaticSessionIdOfDevice(staticSessionId, device.id))) &&
        (useEmptyPassphrase === undefined ||
            deviceUseEmptyPassphrase === undefined ||
            deviceUseEmptyPassphrase === useEmptyPassphrase)
    );
};

/**
 * Finds the one wallet in Suite the caller has named. A wallet Suite has authorized wins. Only when
 * none matches, it is a connected device whose wallet Suite has not authorized yet, as in a Suite
 * Web popup, which runs no discovery. Connect then verifies the wallet, see `getConnectDevice`.
 * Undefined when there is none, or when there are several.
 */
export const findRequestedDevice = (devices: TrezorDevice[], requestedDevice: RequestedDevice) => {
    const findOne = (isMatch: (device: TrezorDevice) => boolean) => {
        const matchingDevices = devices.filter(
            device =>
                !!device.features && device.id !== PORTFOLIO_TRACKER_DEVICE_ID && isMatch(device),
        );

        return matchingDevices.length === 1 ? matchingDevices[0] : undefined;
    };
    const isAuthorized = (device: TrezorDevice) => !!device.state?.staticSessionId;
    const hasAuthorizedMatch = devices.some(
        device => isAuthorized(device) && isRequestedWallet(device, requestedDevice),
    );

    return hasAuthorizedMatch
        ? findOne(device => isAuthorized(device) && isRequestedWallet(device, requestedDevice))
        : findOne(
              device =>
                  !isAuthorized(device) && isRequestedUnauthorizedDevice(device, requestedDevice),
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
        (staticSessionId === undefined ||
            isSameWallet(device.state.staticSessionId, staticSessionId)) &&
        (useEmptyPassphrase === undefined || device.useEmptyPassphrase === useEmptyPassphrase)
    );
};

/**
 * The wallet of the call as Connect takes it. Suite has not authorized the wallet of a device it
 * has found for a caller who named one, so the caller's id and passphrase mode name it, and Connect
 * verifies that the device unlocks that wallet.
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
            staticSessionId !== undefined && !!id && isStaticSessionIdOfDevice(staticSessionId, id)
                ? { staticSessionId }
                : state,
        useEmptyPassphrase: useEmptyPassphrase ?? requestedDevice.useEmptyPassphrase,
    };
};
