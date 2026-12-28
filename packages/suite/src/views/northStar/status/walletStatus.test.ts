import { asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import {
    type DeviceReadinessInput,
    getDeviceBlock,
    getDeviceReadiness,
    getWalletStatus,
    hasUnpricedHolding,
    isNetworkDown,
    scopeWalletStatus,
} from './walletStatus';

const BTC = asNetworkSymbol('btc');
const ETH = asNetworkSymbol('eth');
const SOL = asNetworkSymbol('sol');

const READY_DEVICE: DeviceReadinessInput = {
    isConnected: true,
    isAvailable: true,
    isAcquired: true,
    isInNormalMode: true,
    isUnlocked: true,
};

const getStatus = (overrides: Partial<Parameters<typeof getWalletStatus>[0]> = {}) =>
    getWalletStatus({
        isOnline: true,
        discoveryPhase: 'done',
        device: READY_DEVICE,
        downNetworkSymbols: [],
        networkSymbols: [BTC, ETH],
        assets: [{ amount: '1', fiatValue: new BigNumber(10) }],
        ...overrides,
    });

describe(getDeviceReadiness.name, () => {
    it('is none without a device', () => {
        expect(getDeviceReadiness(undefined)).toBe('none');
    });

    it('is disconnected for a remembered wallet, whatever else is known', () => {
        expect(getDeviceReadiness({ ...READY_DEVICE, isConnected: false })).toBe('disconnected');
    });

    it.each([
        ['another passphrase or session', { isAvailable: false }],
        ['held by another application', { isAcquired: false }],
        ['bootloader', { isInNormalMode: false }],
    ])('is unavailable for %s', (_name, change) => {
        expect(getDeviceReadiness({ ...READY_DEVICE, ...change })).toBe('unavailable');
    });

    it('is locked only when the device says it is', () => {
        expect(getDeviceReadiness({ ...READY_DEVICE, isUnlocked: false })).toBe('locked');
        expect(getDeviceReadiness({ ...READY_DEVICE, isUnlocked: undefined })).toBe('ready');
    });
});

describe(isNetworkDown.name, () => {
    it('does not count a backend that was never connected', () => {
        expect(isNetworkDown({ connected: false })).toBe(false);
    });

    it('counts a backend that reported an error or is reconnecting', () => {
        expect(isNetworkDown({ connected: false, error: 'timeout' })).toBe(true);
        expect(isNetworkDown({ connected: false, reconnectionTime: 1 })).toBe(true);
    });

    it('does not count a connected backend that still carries an old error', () => {
        expect(isNetworkDown({ connected: true, error: 'timeout' })).toBe(false);
    });
});

describe(hasUnpricedHolding.name, () => {
    it('ignores an unpriced asset that holds nothing', () => {
        expect(hasUnpricedHolding([{ amount: '0', fiatValue: undefined }])).toBe(false);
    });

    it('finds a held asset without a price', () => {
        expect(
            hasUnpricedHolding([
                { amount: '1', fiatValue: new BigNumber(1) },
                { amount: '0.5', fiatValue: undefined },
            ]),
        ).toBe(true);
    });
});

describe(getWalletStatus.name, () => {
    it('reports nothing for a wallet that is fine', () => {
        expect(getStatus()).toEqual({
            isDiscoveryRunning: false,
            hasDiscoveryError: false,
            isOffline: false,
            deviceReadiness: 'ready',
            networksDown: [],
            hasMissingRates: false,
        });
    });

    it('lists only the down networks the wallet is on, in the wallet order', () => {
        expect(getStatus({ downNetworkSymbols: [SOL, ETH, BTC] }).networksDown).toEqual([BTC, ETH]);
    });

    it('does not list networks one by one while offline', () => {
        const status = getStatus({ isOnline: false, downNetworkSymbols: [BTC, ETH] });

        expect(status.isOffline).toBe(true);
        expect(status.networksDown).toEqual([]);
    });

    it('tells a running discovery from a failed one', () => {
        expect(getStatus({ discoveryPhase: 'running' })).toMatchObject({
            isDiscoveryRunning: true,
            hasDiscoveryError: false,
        });
        expect(getStatus({ discoveryPhase: 'failed' })).toMatchObject({
            isDiscoveryRunning: false,
            hasDiscoveryError: true,
        });
    });
});

describe(scopeWalletStatus.name, () => {
    it('keeps only the networks and prices of the part it is narrowed to', () => {
        const status = getStatus({
            downNetworkSymbols: [BTC, ETH],
            assets: [{ amount: '1', fiatValue: undefined }],
        });

        expect(
            scopeWalletStatus({
                status,
                networkSymbols: [ETH],
                assets: [{ amount: '1', fiatValue: new BigNumber(3) }],
            }),
        ).toMatchObject({ networksDown: [ETH], hasMissingRates: false });
    });
});

describe(getDeviceBlock.name, () => {
    it.each(['disconnected', 'unavailable', 'none'] as const)('blocks when %s', deviceReadiness => {
        expect(getDeviceBlock({ deviceReadiness, isDiscoveryRunning: false })).toBe(
            deviceReadiness,
        );
    });

    it('does not block a locked Trezor: Suite asks for the PIN', () => {
        expect(
            getDeviceBlock({ deviceReadiness: 'locked', isDiscoveryRunning: false }),
        ).toBeUndefined();
    });

    it('waits for discovery before anything is added', () => {
        expect(getDeviceBlock({ deviceReadiness: 'ready', isDiscoveryRunning: true })).toBe(
            'discovery-running',
        );
    });
});
