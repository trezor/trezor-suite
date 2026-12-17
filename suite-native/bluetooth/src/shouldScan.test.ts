import {
    type ScanConditions,
    isBluetoothReady,
    shouldForgetIdleDevices,
    shouldScan,
} from './shouldScan';

const scanningForKnownDevices: ScanConditions = {
    isAppActive: true,
    isPermissionPending: false,
    hasPermission: true,
    isAdapterEnabled: true,
    hasScanFailed: false,
    isPairingActive: false,
    hasKnownDevices: true,
};

describe(shouldScan.name, () => {
    it.each<[string, Partial<ScanConditions>, boolean]>([
        ['scans for saved devices', {}, true],
        [
            'scans for new devices while pairing',
            { hasKnownDevices: false, isPairingActive: true },
            true,
        ],
        ['scans while pairing with saved devices', { isPairingActive: true }, true],
        ['does not scan without saved devices or pairing', { hasKnownDevices: false }, false],
        ['does not scan in the background', { isAppActive: false }, false],
        ['does not scan while permission is being queried', { isPermissionPending: true }, false],
        ['does not scan without permission', { hasPermission: false }, false],
        ['does not scan with the adapter off', { isAdapterEnabled: false }, false],
        ['does not retry a failed scan', { hasScanFailed: true, isPairingActive: true }, false],
    ])('%s', (_, conditions, expected) => {
        expect(shouldScan({ ...scanningForKnownDevices, ...conditions })).toBe(expected);
    });
});

describe(isBluetoothReady.name, () => {
    it('ignores the conditions that only decide about scanning', () => {
        const conditions: ScanConditions = {
            ...scanningForKnownDevices,
            hasScanFailed: true,
            hasKnownDevices: false,
        };
        expect(isBluetoothReady(conditions)).toBe(true);
    });
});

describe(shouldForgetIdleDevices.name, () => {
    it.each<[string, Partial<ScanConditions>, boolean]>([
        ['keeps devices while scanning for saved devices', {}, false],
        ['keeps devices while pairing', { hasKnownDevices: false, isPairingActive: true }, false],
        ['forgets devices nobody looks for', { hasKnownDevices: false }, true],
        [
            'forgets devices nobody looks for after a failed scan',
            { hasKnownDevices: false, hasScanFailed: true },
            true,
        ],
        [
            'keeps devices of a suspended scan',
            { hasKnownDevices: false, isAppActive: false },
            false,
        ],
    ])('%s', (_, conditions, expected) => {
        expect(shouldForgetIdleDevices({ ...scanningForKnownDevices, ...conditions })).toBe(
            expected,
        );
    });
});
