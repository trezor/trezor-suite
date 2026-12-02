import { type Branded } from '@trezor/type-utils';

/**
 * A JSON value stored through the platform encryption, `storage-record-v1:<json>`. The prefix labels
 * it among the other secrets, so the safeStorage decryption may return it (see
 * `isSafeStorageDecryptedValue` in `desktop-app-main`).
 */
export type StorageRecord = string & Branded<'StorageRecord'>;

const STORAGE_RECORD_PREFIX = 'storage-record-v1:';

export const isStorageRecord = (value: string): value is StorageRecord =>
    value.startsWith(STORAGE_RECORD_PREFIX);

export const serializeStorageRecord = (value: unknown) =>
    `${STORAGE_RECORD_PREFIX}${JSON.stringify(value)}` as StorageRecord;

export const parseStorageRecord = (record: StorageRecord): unknown =>
    JSON.parse(record.slice(STORAGE_RECORD_PREFIX.length));
