import { type DeviceWithEmptyPath, asDeviceKey } from '@suite-common/suite-types';
import { type StaticSessionId } from '@trezor/connect';
import { DeviceModelInternal } from '@trezor/device-utils';

export const DEMO_WALLET_DEVICE_ID = 'demoWalletDevice';

// An account key is built from this id and must not contain a dash.
export const DEMO_WALLET_STATIC_SESSION_ID: StaticSessionId = `demoWallet@${DEMO_WALLET_DEVICE_ID}:0`;

/**
 * The wallet the demo accounts belong to, shaped like a wallet whose Trezor is unplugged. It is
 * not remembered: storage saves accounts and transactions only for remembered wallets, so the demo
 * data never reaches the database, and discovery runs only for a connected device.
 */
export const demoWalletDevice: DeviceWithEmptyPath = {
    type: 'acquired',
    key: asDeviceKey(DEMO_WALLET_DEVICE_ID),
    id: DEMO_WALLET_DEVICE_ID,
    path: '',
    label: 'Demo wallet',
    name: 'Trezor Safe 5',
    status: 'available',
    mode: 'normal',
    firmware: 'valid',
    state: {
        staticSessionId: DEMO_WALLET_STATIC_SESSION_ID,
    },
    descriptor: {
        apiType: 'usb',
    },
    features: {
        vendor: 'trezor.io',
        major_version: 2,
        minor_version: 9,
        patch_version: 0,
        bootloader_mode: null,
        device_id: DEMO_WALLET_DEVICE_ID,
        pin_protection: true,
        passphrase_protection: false,
        language: 'en-US',
        label: 'Demo wallet',
        initialized: true,
        revision: '0000000000000000000000000000000000000000',
        bootloader_hash: null,
        imported: null,
        unlocked: false,
        firmware_present: null,
        backup_availability: 'NotAvailable',
        flags: 0,
        model: 'Safe 5',
        internal_model: DeviceModelInternal.T3T1,
        fw_major: null,
        fw_minor: null,
        fw_patch: null,
        fw_vendor: null,
        unfinished_backup: false,
        no_backup: false,
        recovery_status: 'Nothing',
        capabilities: [],
        backup_type: 'Slip39_Single_Extendable',
        sd_card_present: false,
        sd_protection: false,
        wipe_code_protection: false,
        session_id: null,
        passphrase_always_on_device: false,
        safety_checks: 'Strict',
        auto_lock_delay_ms: 600000,
        display_rotation: 'North',
        experimental_features: false,
    },
    connected: false,
    available: false,
    remember: false,
    useEmptyPassphrase: true,
    ts: 0,
    firstConnectedTimestamp: 0,
    metadata: {},
    passwords: {},
    unavailableCapabilities: {},
    availableTranslations: {},
    authenticityChecks: {
        firmwareRevision: { success: true },
        firmwareHash: { success: true },
    },
};
