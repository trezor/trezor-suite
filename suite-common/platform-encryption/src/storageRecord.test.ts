import { isStorageRecord, parseStorageRecord, serializeStorageRecord } from './storageRecord';

describe('storage record', () => {
    it('round-trips a JSON value', () => {
        const record = serializeStorageRecord({ label: 'My Trezor', accounts: [1, 2] });

        expect(isStorageRecord(record)).toBe(true);
        expect(parseStorageRecord(record)).toEqual({ label: 'My Trezor', accounts: [1, 2] });
    });

    it('does not recognize other values', () => {
        expect(isStorageRecord('{"label":"My Trezor"}')).toBe(false);
    });
});
