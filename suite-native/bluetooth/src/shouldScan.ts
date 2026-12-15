export type BluetoothReadiness = {
    isAppActive: boolean;
    isPermissionPending: boolean;
    hasPermission: boolean;
    isAdapterEnabled: boolean;
};

/** Whether the app may use Bluetooth at all, i.e. scan for devices or connect to them. */
export const isBluetoothReady = ({
    isAppActive,
    isPermissionPending,
    hasPermission,
    isAdapterEnabled,
}: BluetoothReadiness) => isAppActive && !isPermissionPending && hasPermission && isAdapterEnabled;

export type ScanConditions = BluetoothReadiness & {
    // A failed scan, e.g. with location services off on Android, would fail again right away.
    hasScanFailed: boolean;
    isPairingActive: boolean;
    hasKnownDevices: boolean;
};

export const shouldScan = (conditions: ScanConditions) =>
    isBluetoothReady(conditions) &&
    !conditions.hasScanFailed &&
    (conditions.isPairingActive || conditions.hasKnownDevices);

/**
 * Whether idle nearby devices are forgotten, so that only a fresh advertisement shows them again.
 * Without saved devices or pairing, nobody looks at them anymore, even if the last scan failed.
 * A scan that is only suspended, e.g. in the background, keeps them as stale, e.g. for the open
 * device list.
 */
export const shouldForgetIdleDevices = (conditions: Omit<ScanConditions, 'hasScanFailed'>) =>
    isBluetoothReady(conditions) && !conditions.isPairingActive && !conditions.hasKnownDevices;
