import { isArrayMember } from '@trezor/utils';

import { WARD_STORAGE_TABLES, type WardStorageTable } from './wardStorageTypes';

// The shapes wardd's process sends: a `crypto.randomUUID()`, its owner key (a SHA-256), a ward id
// as wardd normalizes it, and `linkId`/`attestationId`.
const STORE_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const OWNER_KEY_PATTERN = /^[0-9a-f]{64}$/;
const WARD_ID_PATTERN = /^(?:[0-9a-f]{2})+$/;
const ROW_KEY_PATTERN = /^[0-9a-f]{32}$/;

// wardd's counters are 32-bit.
const MAX_TO_COUNTER = 0xffffffff;

export const isWardStoreId = (value: unknown): value is string =>
    typeof value === 'string' && STORE_ID_PATTERN.test(value);

export const isWardOwnerKey = (value: unknown): value is string =>
    typeof value === 'string' && OWNER_KEY_PATTERN.test(value);

export const isWardId = (value: unknown): value is string =>
    typeof value === 'string' && WARD_ID_PATTERN.test(value);

export const isWardRowKey = (value: unknown): value is string =>
    typeof value === 'string' && ROW_KEY_PATTERN.test(value);

export const isWardToCounter = (value: unknown): value is number =>
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    value <= MAX_TO_COUNTER;

export const isWardStorageTable = (value: unknown): value is WardStorageTable =>
    typeof value === 'string' && isArrayMember(value, WARD_STORAGE_TABLES);
