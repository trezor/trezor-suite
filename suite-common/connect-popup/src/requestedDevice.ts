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

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const isRequestedDevice = (
    device: Partial<Record<keyof RequestedDevice, unknown>>,
): device is RequestedDevice => {
    const { staticSessionId, path, instance, useEmptyPassphrase } = device;

    return (
        (staticSessionId === undefined || isStaticSessionId(staticSessionId)) &&
        (path === undefined || typeof path === 'string') &&
        (instance === undefined || typeof instance === 'number') &&
        (useEmptyPassphrase === undefined || typeof useEmptyPassphrase === 'boolean')
    );
};

/**
 * Reads the wallet the caller named in the `device` param. Undefined when it named none, null when
 * the param is not valid.
 */
export const parseRequestedDevice = (payload: unknown): RequestedDevice | null | undefined => {
    const device = isPlainObject(payload) ? (payload.device ?? undefined) : undefined;
    if (device === undefined) return undefined;
    if (!isPlainObject(device)) return null;

    const { state, path, instance, useEmptyPassphrase } = device;
    const requestedDevice = {
        // Connect accepts the id on its own or in a state object.
        staticSessionId: (isPlainObject(state) ? state.staticSessionId : state) ?? undefined,
        // A remembered device which is not connected has an empty path.
        path: path || undefined,
        instance: instance ?? undefined,
        useEmptyPassphrase: useEmptyPassphrase ?? undefined,
    };
    if (Object.values(requestedDevice).every(field => field === undefined)) return undefined;

    return isRequestedDevice(requestedDevice) ? requestedDevice : null;
};

/** Whether the caller named the wallet of the call, so that the user does not pick it. */
export const isDeviceRequested = (payload: unknown) => parseRequestedDevice(payload) !== undefined;

// Suite does not know the id of a device it has not read yet, e.g. one locked with its PIN.
const canBeDeviceOfWallet = ({ id, features }: TrezorDevice, staticSessionId: StaticSessionId) =>
    !features || id === parseStaticSessionId(staticSessionId).deviceId;

// A wallet Suite has authorized.
const isRequestedWallet = (
    { state, connected, ...device }: TrezorDevice,
    { staticSessionId, path, instance, useEmptyPassphrase }: RequestedDevice,
) => {
    if (!state?.staticSessionId) return false;

    // The id alone names the wallet. The path and the instance which come with it can be out of
    // date, and `useEmptyPassphrase: false` is only the default of Connect.
    if (staticSessionId !== undefined) return isSameWallet(state.staticSessionId, staticSessionId);

    return (
        connected &&
        (path === undefined || device.path === path) &&
        (instance === undefined || (device.instance ?? 0) === instance) &&
        (useEmptyPassphrase === undefined || device.useEmptyPassphrase === useEmptyPassphrase)
    );
};

// A device whose wallet Suite has not authorized, so only the device itself can rule it out.
const canHaveRequestedWallet = (
    device: TrezorDevice,
    { staticSessionId, path }: RequestedDevice,
) => {
    if (device.state?.staticSessionId || !device.connected) return false;
    if (staticSessionId !== undefined) return canBeDeviceOfWallet(device, staticSessionId);

    return path === undefined || device.path === path;
};

/**
 * Finds the wallets in Suite which match the one the caller has named. Wallets Suite has authorized
 * win. Only when none matches, they are connected devices whose wallet Suite has not authorized yet,
 * as in a Suite Web popup, which runs no discovery, and only then connected devices Suite has not
 * read yet. Connect then verifies the wallet, see `getConnectDevice`.
 */
export const findRequestedDevices = (devices: TrezorDevice[], requestedDevice: RequestedDevice) => {
    const wallets = devices.filter(({ id }) => id !== PORTFOLIO_TRACKER_DEVICE_ID);
    // Connect gives a device another path each time it starts, as in every Suite Web popup, so
    // a path which no connected device has is an old one and names nothing.
    const isPathCurrent = wallets.some(
        ({ connected, path }) => connected && path === requestedDevice.path,
    );
    const namedDevice = isPathCurrent ? requestedDevice : { ...requestedDevice, path: undefined };

    const authorizedWallets = wallets.filter(device => isRequestedWallet(device, namedDevice));
    if (authorizedWallets.length) return authorizedWallets;

    const possibleDevices = wallets.filter(device => canHaveRequestedWallet(device, namedDevice));
    const readDevices = possibleDevices.filter(({ features }) => !!features);

    return readDevices.length ? readDevices : possibleDevices;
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
        ({ id, connected }) => connected && id !== PORTFOLIO_TRACKER_DEVICE_ID,
    );
    if (connectedDevices.some(({ features }) => !features)) return true;

    // A wallet named by its id can turn up only on the device of that id, others on any device.
    return !connectedDevices.some(
        device => staticSessionId === undefined || canBeDeviceOfWallet(device, staticSessionId),
    );
};

/**
 * Whether what Suite knows of a device does not contradict the wallet the caller has named. Suite
 * reads and authorizes a device in place, under the same key, so a call bound to it before can find
 * another device or wallet there later.
 */
export const isRequestedWalletOrUnknown = (
    device: TrezorDevice,
    requestedDevice: RequestedDevice | null | undefined,
) => {
    const { staticSessionId, useEmptyPassphrase } = requestedDevice ?? {};
    const authorizedId = device.state?.staticSessionId;

    if (staticSessionId !== undefined) {
        return authorizedId
            ? isSameWallet(authorizedId, staticSessionId)
            : canBeDeviceOfWallet(device, staticSessionId);
    }

    return (
        !authorizedId ||
        useEmptyPassphrase === undefined ||
        device.useEmptyPassphrase === useEmptyPassphrase
    );
};

/**
 * The wallet of the call as Connect takes it. While Suite has not authorized the wallet, the
 * caller's id and passphrase mode name it. The id is always sent, so that Connect refuses a device
 * which unlocks another wallet.
 */
export const getConnectDevice = (
    { path, instance, state, useEmptyPassphrase }: TrezorDevice,
    requestedDevice: RequestedDevice | null | undefined,
) => {
    if (state?.staticSessionId || !requestedDevice) {
        return { path, instance, state, useEmptyPassphrase };
    }

    const { staticSessionId } = requestedDevice;

    return {
        path,
        instance,
        state: staticSessionId === undefined ? state : { staticSessionId },
        useEmptyPassphrase: useEmptyPassphrase ?? requestedDevice.useEmptyPassphrase,
    };
};
