import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';

import {
    type DecryptionError,
    DecryptionFailed,
    type EncryptedHex,
    type EncryptionError,
    type PlatformEncryptionDep,
    type StorageRecord,
    parseStorageRecord,
    serializeStorageRecord,
} from '@suite-common/platform-encryption';
import { type DeviceWithEmptyPath } from '@suite-common/suite-types';
import { type Account, type SuccessfulAccount } from '@suite-common/wallet-types';
import { isAccountSuccessful } from '@suite-common/wallet-utils';
import { type StaticSessionId } from '@trezor/connect';
import { type Branded, type Result, err, exhaustive, ok } from '@trezor/type-utils';

import { type DbDep } from './Db';

/** The hash of the account key, as the key contains the xpub, which reveals every address. */
export type EncryptedAccountId = string & Branded<'EncryptedAccountId'>;

/**
 * A remembered device or account encrypted at rest. `deviceState` stays readable, so the records of
 * a forgotten device can be removed without decrypting them.
 */
export type EncryptedWalletRecord = {
    id: StaticSessionId | EncryptedAccountId;
    deviceState: StaticSessionId;
    encrypted: EncryptedHex<StorageRecord>;
};

type EncryptedWalletStore = 'encryptedDevices' | 'encryptedAccounts';

export type WalletRecords = {
    devices: DeviceWithEmptyPath[];
    accounts: Account[];
};

/**
 * Stores the remembered devices and accounts encrypted when the platform can, and in plaintext when
 * nothing can encrypt.
 */
export type WalletRecordStorage = {
    /** Fails when any record cannot be decrypted, so that no remembered wallet is partially lost. */
    loadEncrypted: () => Promise<Result<WalletRecords, DecryptionError>>;
    saveDevice: (device: DeviceWithEmptyPath, staticSessionId: StaticSessionId) => Promise<void>;
    saveAccounts: (accounts: SuccessfulAccount[]) => Promise<void>;
    removeDevice: (staticSessionId: StaticSessionId) => Promise<void>;
    removeAccount: (account: Account) => Promise<void>;
    /** Moves the records stored in plaintext, e.g. before the encryption, to the encrypted stores. */
    encryptPlaintext: () => Promise<void>;
    /** Stores the records again with what encrypts now, e.g. after the passkey was turned off. */
    resave: (records: WalletRecords) => Promise<void>;
};

export type WalletRecordStorageDep = { walletRecordStorage: WalletRecordStorage };

export type WalletRecordStorageDeps = DbDep & PlatformEncryptionDep;

export const getEncryptedAccountId = (accountKey: string) =>
    bytesToHex(sha256(utf8ToBytes(accountKey))) as EncryptedAccountId;

const getContext = (store: EncryptedWalletStore, id: EncryptedWalletRecord['id']) =>
    `${store}:${id}`;

/** Records saved before the encryption, or where it is unavailable, stay in the plaintext stores. */
export const mergeWalletRecords = (
    plaintext: WalletRecords,
    encrypted: WalletRecords,
): WalletRecords => {
    const encryptedDeviceStates = new Set(
        encrypted.devices.map(device => device.state?.staticSessionId),
    );
    const encryptedAccountKeys = new Set(encrypted.accounts.map(account => account.key));

    return {
        devices: [
            ...plaintext.devices.filter(
                device => !encryptedDeviceStates.has(device.state?.staticSessionId),
            ),
            ...encrypted.devices,
        ],
        accounts: [
            ...plaintext.accounts.filter(account => !encryptedAccountKeys.has(account.key)),
            ...encrypted.accounts,
        ],
    };
};

export const createWalletRecordStorage = (deps: WalletRecordStorageDeps): WalletRecordStorage => {
    const encryptRecord = async (
        store: EncryptedWalletStore,
        record: Omit<EncryptedWalletRecord, 'encrypted'>,
        value: DeviceWithEmptyPath | Account,
    ): Promise<Result<EncryptedWalletRecord, EncryptionError>> => {
        const result = await deps.platformEncryption.encrypt({
            value: serializeStorageRecord(value),
            context: getContext(store, record.id),
        });

        return result.success ? ok({ ...record, encrypted: result.payload }) : result;
    };

    const decryptRecord = async <T>(
        store: EncryptedWalletStore,
        record: EncryptedWalletRecord,
    ): Promise<Result<T, DecryptionError>> => {
        const result = await deps.platformEncryption.decrypt({
            value: record.encrypted,
            context: getContext(store, record.id),
        });
        if (!result.success) {
            return result;
        }

        try {
            return ok(parseStorageRecord(result.payload) as T);
        } catch {
            return err(DecryptionFailed());
        }
    };

    const decryptStore = async <T>(
        store: EncryptedWalletStore,
    ): Promise<Result<T[], DecryptionError>> => {
        const records = await deps.db.getItemsExtended(store);
        const results = await Promise.all(records.map(record => decryptRecord<T>(store, record)));
        const failure = results.find(result => !result.success);
        if (failure !== undefined && !failure.success) {
            return failure;
        }

        return ok(results.flatMap(result => (result.success ? [result.payload] : [])));
    };

    const savePlaintextAccount = async (account: SuccessfulAccount) => {
        try {
            await deps.db.addItem('accounts', account, undefined, true);
        } catch (error) {
            // IndexedDB throws an opaque DataError when a keyPath field is missing. Only the names of
            // the missing fields are reported, as their values (descriptor, deviceState) are sensitive.
            const missingKeyPathFields = (['descriptor', 'symbol', 'deviceState'] as const).filter(
                field => !account[field],
            );

            throw new Error(
                missingKeyPathFields.length
                    ? `Cannot save account to storage, missing keyPath field(s): ${missingKeyPathFields.join(', ')}`
                    : `Cannot save account to storage: ${error?.message ?? ''}`,
                { cause: error },
            );
        }
    };

    const removePlaintextAccount = (account: Account) =>
        deps.db.removeItemByPK('accounts', [
            account.descriptor,
            account.symbol,
            account.deviceState,
        ]);

    /** Replaces the plaintext device, if any, so the device is stored only once. */
    const storeEncryptedDevice = async (
        device: DeviceWithEmptyPath,
        staticSessionId: StaticSessionId,
    ): Promise<Result<void, EncryptionError>> => {
        const result = await encryptRecord(
            'encryptedDevices',
            { id: staticSessionId, deviceState: staticSessionId },
            device,
        );
        if (!result.success) {
            return result;
        }

        await deps.db.addItem('encryptedDevices', result.payload, undefined, true);
        await deps.db.removeItemByPK('devices', staticSessionId);

        return ok(undefined);
    };

    /** Replaces the plaintext account, if any, so the account is stored only once. */
    const storeEncryptedAccount = async (
        account: SuccessfulAccount,
    ): Promise<Result<void, EncryptionError>> => {
        const result = await encryptRecord(
            'encryptedAccounts',
            { id: getEncryptedAccountId(account.key), deviceState: account.deviceState },
            account,
        );
        if (!result.success) {
            return result;
        }

        await deps.db.addItem('encryptedAccounts', result.payload, undefined, true);
        await removePlaintextAccount(account);

        return ok(undefined);
    };

    const saveDevice = async (device: DeviceWithEmptyPath, staticSessionId: StaticSessionId) => {
        if (!deps.db.isAccessible()) return;

        const result = await storeEncryptedDevice(device, staticSessionId);
        if (result.success) return;

        const errorType = result.error.type;
        switch (errorType) {
            // Nothing can encrypt on this platform, so the device is stored as it was before.
            case 'EncryptionUnavailable':
                await deps.db.addItem('devices', device, staticSessionId, true);
                await deps.db.removeItemByPK('encryptedDevices', staticSessionId);

                return;
            // The stored record stays as it is until the encryption is unlocked.
            case 'EncryptionLocked':
                return;
            default:
                return exhaustive(errorType);
        }
    };

    const saveAccount = async (account: SuccessfulAccount) => {
        const result = await storeEncryptedAccount(account);
        if (result.success) return;

        const errorType = result.error.type;
        switch (errorType) {
            // Nothing can encrypt on this platform, so the account is stored as it was before.
            case 'EncryptionUnavailable':
                await savePlaintextAccount(account);
                await deps.db.removeItemByPK(
                    'encryptedAccounts',
                    getEncryptedAccountId(account.key),
                );

                return;
            // The stored record stays as it is until the encryption is unlocked.
            case 'EncryptionLocked':
                return;
            default:
                return exhaustive(errorType);
        }
    };

    const saveAccounts = async (accounts: SuccessfulAccount[]) => {
        if (!deps.db.isAccessible()) return;

        await Promise.all(accounts.map(saveAccount));
    };

    const removeDevice = async (staticSessionId: StaticSessionId) => {
        if (!deps.db.isAccessible()) return;

        await Promise.all([
            deps.db.removeItemByPK('devices', staticSessionId),
            deps.db.removeItemByPK('encryptedDevices', staticSessionId),
            deps.db.removeItemByIndex('accounts', 'deviceState', staticSessionId),
            deps.db.removeItemByIndex('encryptedAccounts', 'deviceState', staticSessionId),
        ]);
    };

    const removeAccount = async (account: Account) => {
        if (!deps.db.isAccessible()) return;

        await Promise.all([
            removePlaintextAccount(account),
            deps.db.removeItemByPK('encryptedAccounts', getEncryptedAccountId(account.key)),
        ]);
    };

    const loadEncrypted = async (): Promise<Result<WalletRecords, DecryptionError>> => {
        const [devices, accounts] = await Promise.all([
            decryptStore<DeviceWithEmptyPath>('encryptedDevices'),
            decryptStore<Account>('encryptedAccounts'),
        ]);
        if (!devices.success) {
            return devices;
        }
        if (!accounts.success) {
            return accounts;
        }

        return ok({ devices: devices.payload, accounts: accounts.payload });
    };

    // A plaintext record that already has an encrypted copy is older, so it is only removed. Records
    // that cannot be encrypted now stay as they are.
    const encryptPlaintext = async () => {
        const [devices, accounts, encryptedDevices, encryptedAccounts] = await Promise.all([
            deps.db.getItemsExtended('devices'),
            deps.db.getItemsExtended('accounts'),
            deps.db.getItemsExtended('encryptedDevices'),
            deps.db.getItemsExtended('encryptedAccounts'),
        ]);
        const encryptedIds = new Set(
            [...encryptedDevices, ...encryptedAccounts].map(record => record.id),
        );

        await Promise.all([
            ...devices.map(device => {
                const staticSessionId = device.state?.staticSessionId;
                if (!staticSessionId) return;

                return encryptedIds.has(staticSessionId)
                    ? deps.db.removeItemByPK('devices', staticSessionId)
                    : storeEncryptedDevice(device, staticSessionId);
            }),
            ...accounts
                .filter(isAccountSuccessful)
                .map(account =>
                    encryptedIds.has(getEncryptedAccountId(account.key))
                        ? removePlaintextAccount(account)
                        : storeEncryptedAccount(account),
                ),
        ]);
    };

    const resave = async ({ devices, accounts }: WalletRecords) => {
        if (!deps.db.isAccessible()) return;

        await Promise.all([
            ...devices.map(device => {
                const staticSessionId = device.state?.staticSessionId;

                return staticSessionId && saveDevice(device, staticSessionId);
            }),
            ...accounts.filter(isAccountSuccessful).map(saveAccount),
        ]);
    };

    return {
        loadEncrypted,
        saveDevice,
        saveAccounts,
        removeDevice,
        removeAccount,
        encryptPlaintext,
        resave,
    };
};
