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
