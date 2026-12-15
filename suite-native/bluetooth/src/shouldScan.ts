export type ScanConditions = {
    isAppActive: boolean;
    isPermissionPending: boolean;
    hasPermission: boolean;
    isAdapterEnabled: boolean;
    // A failed scan, e.g. with location services off on Android, would fail again right away.
    hasScanFailed: boolean;
    isPairingActive: boolean;
    hasKnownDevices: boolean;
};

export const shouldScan = ({
    isAppActive,
    isPermissionPending,
    hasPermission,
    isAdapterEnabled,
    hasScanFailed,
    isPairingActive,
    hasKnownDevices,
}: ScanConditions) =>
    isAppActive &&
    !isPermissionPending &&
    hasPermission &&
    isAdapterEnabled &&
    !hasScanFailed &&
    (isPairingActive || hasKnownDevices);
