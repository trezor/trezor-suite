export const TrezorService = {
    // UUID of the Bluetooth service used to identify a BLE device as Trezor.
    uuid: '8c000001-a59b-4d58-a9ad-073df69fa1b1',
    characteristics: {
        writeUuid: '8c000002-a59b-4d58-a9ad-073df69fa1b1',
        notifyUuid: '8c000003-a59b-4d58-a9ad-073df69fa1b1',
        pushUuid: '8c000004-a59b-4d58-a9ad-073df69fa1b1',
    },
} as const;

export const BatteryService = {
    // UUID of the standardized Battery service.
    uuid: '0000180f-0000-1000-8000-00805f9b34fb',
    characteristics: {
        batteryLevelUuid: '00002a19-0000-1000-8000-00805f9b34fb',
    },
} as const;
