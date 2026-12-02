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
import { type Account } from '@suite-common/wallet-types';
import { type Result, err, ok } from '@trezor/type-utils';

import { type DbDep } from './Db';

/**
 * A remembered device or account encrypted at rest. `deviceState` stays readable, so the records of
 * a forgotten device can be removed without decrypting them.
 */
export type EncryptedWalletRecord = {
    id: string;
    deviceState: string;
    encrypted: EncryptedHex<StorageRecord>;
};

export type EncryptedWalletStore = 'encryptedDevices' | 'encryptedAccounts';

type EncryptWalletRecordParams = {
    store: EncryptedWalletStore;
    id: string;
    deviceState: string;
    value: DeviceWithEmptyPath | Account;
};

const getContext = (store: EncryptedWalletStore, id: string) => `${store}:${id}`;

// The account key contains the descriptor (xpub), which would reveal every address of the account.
export const getEncryptedAccountId = (accountKey: string) =>
    bytesToHex(sha256(utf8ToBytes(accountKey)));

export const encryptWalletRecord = async (
    deps: PlatformEncryptionDep,
    { store, id, deviceState, value }: EncryptWalletRecordParams,
): Promise<Result<EncryptedWalletRecord, EncryptionError>> => {
    const result = await deps.platformEncryption.encrypt({
        value: serializeStorageRecord(value),
        context: getContext(store, id),
    });

    return result.success ? ok({ id, deviceState, encrypted: result.payload }) : result;
};

type WalletRecordsDeps = DbDep & PlatformEncryptionDep;

export const removePlaintextAccount = (deps: DbDep, account: Account) =>
    deps.db.removeItemByPK('accounts', [account.descriptor, account.symbol, account.deviceState]);

/** Replaces the plaintext device, if any, so the device is stored only once. */
export const writeEncryptedDevice = async (deps: DbDep, record: EncryptedWalletRecord) => {
    await deps.db.addItem('encryptedDevices', record, undefined, true);
    await deps.db.removeItemByPK('devices', record.id);
};

/** Replaces the plaintext account, if any, so the account is stored only once. */
export const writeEncryptedAccount = async (
    deps: DbDep,
    account: Account,
    record: EncryptedWalletRecord,
) => {
    await deps.db.addItem('encryptedAccounts', record, undefined, true);
    await removePlaintextAccount(deps, account);
};

const decryptWalletRecord = async <T>(
    deps: PlatformEncryptionDep,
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
    deps: WalletRecordsDeps,
    store: EncryptedWalletStore,
): Promise<Result<T[], DecryptionError>> => {
    const records = await deps.db.getItemsExtended(store);
    const results = await Promise.all(
        records.map(record => decryptWalletRecord<T>(deps, store, record)),
    );
    const values: T[] = [];
    for (const result of results) {
        if (!result.success) {
            return result;
        }
        values.push(result.payload);
    }

    return ok(values);
};

export type WalletRecords = {
    devices: DeviceWithEmptyPath[];
    accounts: Account[];
};

/** Fails when any record cannot be decrypted, so that no remembered wallet is partially lost. */
export const loadEncryptedWalletRecords = async (
    deps: WalletRecordsDeps,
): Promise<Result<WalletRecords, DecryptionError>> => {
    const [devices, accounts] = await Promise.all([
        decryptStore<DeviceWithEmptyPath>(deps, 'encryptedDevices'),
        decryptStore<Account>(deps, 'encryptedAccounts'),
    ]);
    if (!devices.success) {
        return devices;
    }
    if (!accounts.success) {
        return accounts;
    }

    return ok({ devices: devices.payload, accounts: accounts.payload });
};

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

/**
 * Moves the devices and accounts stored in plaintext, before the encryption or while it was
 * unavailable, to the encrypted stores. A plaintext record that already has an encrypted copy is
 * older, so it is only removed. Records that cannot be encrypted now stay as they are.
 */
export const encryptPlaintextWalletRecords = async (deps: WalletRecordsDeps) => {
    const [devices, accounts, encryptedDevices, encryptedAccounts] = await Promise.all([
        deps.db.getItemsExtended('devices'),
        deps.db.getItemsExtended('accounts'),
        deps.db.getItemsExtended('encryptedDevices'),
        deps.db.getItemsExtended('encryptedAccounts'),
    ]);
    const encryptedDeviceIds = new Set(encryptedDevices.map(record => record.id));
    const encryptedAccountIds = new Set(encryptedAccounts.map(record => record.id));

    const encryptDevice = async (device: DeviceWithEmptyPath) => {
        const staticSessionId = device.state?.staticSessionId;
        if (!staticSessionId) return;
        if (encryptedDeviceIds.has(staticSessionId)) {
            return deps.db.removeItemByPK('devices', staticSessionId);
        }

        const result = await encryptWalletRecord(deps, {
            store: 'encryptedDevices',
            id: staticSessionId,
            deviceState: staticSessionId,
            value: device,
        });
        if (result.success) {
            await writeEncryptedDevice(deps, result.payload);
        }
    };

    const encryptAccount = async (account: Account) => {
        const id = getEncryptedAccountId(account.key);
        if (encryptedAccountIds.has(id)) {
            return removePlaintextAccount(deps, account);
        }

        const result = await encryptWalletRecord(deps, {
            store: 'encryptedAccounts',
            id,
            deviceState: account.deviceState,
            value: account,
        });
        if (result.success) {
            await writeEncryptedAccount(deps, account, result.payload);
        }
    };

    await Promise.all([...devices.map(encryptDevice), ...accounts.map(encryptAccount)]);
};
