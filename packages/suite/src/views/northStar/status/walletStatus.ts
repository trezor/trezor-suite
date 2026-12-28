import { type NetworkSymbol } from '@trezor/network-module-types';

import { type MultichainAsset } from '../multichainAccounts/multichainAccountTypes';

/**
 * Whether the Trezor can be asked for something right now.
 * - `ready`: connected and unlocked.
 * - `locked`: connected, waiting for its PIN. Suite asks for it when it is needed.
 * - `disconnected`: a remembered wallet whose Trezor is not plugged in.
 * - `unavailable`: plugged in but not usable for this wallet, such as bootloader mode, another
 *   passphrase, or a device another application holds.
 * - `none`: no wallet is selected.
 */
export type DeviceReadiness = 'ready' | 'locked' | 'disconnected' | 'unavailable' | 'none';

export type DeviceReadinessInput = {
    isConnected: boolean;
    isAvailable: boolean;
    isAcquired: boolean;
    isInNormalMode: boolean;
    /** Undefined when the device has not said. */
    isUnlocked: boolean | undefined;
};

export type NetworkConnection = {
    connected: boolean;
    error?: string;
    reconnectionTime?: number;
};

export type DiscoveryPhase = 'running' | 'failed' | 'done';

/** What stands between the user and up-to-date numbers, or a working action. */
export type WalletStatus = {
    isDiscoveryRunning: boolean;
    hasDiscoveryError: boolean;
    isOffline: boolean;
    deviceReadiness: DeviceReadiness;
    /** Networks whose backend does not answer: their balances may be out of date. */
    networksDown: NetworkSymbol[];
    /** Something is held that Suite has no price for, so the totals leave it out. */
    hasMissingRates: boolean;
};

type StatusAsset = Pick<MultichainAsset, 'amount' | 'fiatValue'>;

export const getDeviceReadiness = (device: DeviceReadinessInput | undefined): DeviceReadiness => {
    if (device === undefined) {
        return 'none';
    }
    if (!device.isConnected) {
        return 'disconnected';
    }
    if (!device.isAvailable || !device.isAcquired || !device.isInNormalMode) {
        return 'unavailable';
    }

    return device.isUnlocked === false ? 'locked' : 'ready';
};

/**
 * A network counts as down once its backend reported an error or is being reconnected. One that
 * simply has not been connected yet is not down: Suite connects to a backend when it needs it.
 */
export const isNetworkDown = ({ connected, error, reconnectionTime }: NetworkConnection): boolean =>
    !connected && (error !== undefined || reconnectionTime !== undefined);

export const hasUnpricedHolding = (assets: readonly StatusAsset[]): boolean =>
    assets.some(({ amount, fiatValue }) => fiatValue === undefined && Number(amount) > 0);

type GetWalletStatusParams = {
    isOnline: boolean;
    discoveryPhase: DiscoveryPhase;
    device: DeviceReadinessInput | undefined;
    /** Every network whose backend is down, used or not. */
    downNetworkSymbols: readonly NetworkSymbol[];
    /** The networks the wallet's listed accounts are on. */
    networkSymbols: readonly NetworkSymbol[];
    assets: readonly StatusAsset[];
};

export const getWalletStatus = ({
    isOnline,
    discoveryPhase,
    device,
    downNetworkSymbols,
    networkSymbols,
    assets,
}: GetWalletStatusParams): WalletStatus => ({
    isDiscoveryRunning: discoveryPhase === 'running',
    hasDiscoveryError: discoveryPhase === 'failed',
    isOffline: !isOnline,
    deviceReadiness: getDeviceReadiness(device),
    // Offline explains every network at once, so they are not also listed one by one.
    networksDown: isOnline
        ? networkSymbols.filter(networkSymbol => downNetworkSymbols.includes(networkSymbol))
        : [],
    hasMissingRates: hasUnpricedHolding(assets),
});

type ScopeWalletStatusParams = {
    status: WalletStatus;
    /** The networks of the part of the wallet a page or dialog is about. */
    networkSymbols: readonly NetworkSymbol[];
    assets: readonly StatusAsset[];
};

/** The wallet's status narrowed to one account or one asset: only its networks and prices count. */
export const scopeWalletStatus = ({
    status,
    networkSymbols,
    assets,
}: ScopeWalletStatusParams): WalletStatus => ({
    ...status,
    networksDown: status.networksDown.filter(networkSymbol =>
        networkSymbols.includes(networkSymbol),
    ),
    hasMissingRates: hasUnpricedHolding(assets),
});

/**
 * Why a step that needs the Trezor cannot go ahead. A locked Trezor does not block: Suite asks
 * for the PIN when the step starts.
 */
export type DeviceBlock = 'disconnected' | 'unavailable' | 'none' | 'discovery-running';

type GetDeviceBlockParams = Pick<WalletStatus, 'deviceReadiness' | 'isDiscoveryRunning'>;

export const getDeviceBlock = ({
    deviceReadiness,
    isDiscoveryRunning,
}: GetDeviceBlockParams): DeviceBlock | undefined => {
    switch (deviceReadiness) {
        case 'disconnected':
        case 'unavailable':
        case 'none':
            return deviceReadiness;
        case 'ready':
        case 'locked':
            // Suite adds accounts only once it knows which ones exist.
            return isDiscoveryRunning ? 'discovery-running' : undefined;
        default:
            return undefined;
    }
};
