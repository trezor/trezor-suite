import { datetimeToLocktime } from './datetimeToLocktime';

describe(datetimeToLocktime.name, () => {
    test.each([
        ['08/07/2025', Date.UTC(2025, 6, 8, 0, 0, 0) / 1000],
        ['08/07/2025 14:30', Date.UTC(2025, 6, 8, 14, 30, 0) / 1000],
        ['08/07/2025 14:30:45', Date.UTC(2025, 6, 8, 14, 30, 45) / 1000],
        ['1/2/2025', Date.UTC(2025, 1, 1, 0, 0, 0) / 1000],
        ['8/7/2025 4:30', Date.UTC(2025, 6, 8, 4, 30, 0) / 1000],
        ['1/2/2025 3:4:5', Date.UTC(2025, 1, 1, 3, 4, 5) / 1000],
    ])('parses %s into UTC timestamp %i', (input, expected) => {
        expect(datetimeToLocktime(input)).toBe(expected);
    });

    test.each([
        ['undefined input', undefined],
        ['non-date text', 'not a date'],
        ['non-existent calendar date', '31/02/2025'],
        ['out-of-range hour', '01/02/2025 24:00'],
        ['timestamp below BTC_LOCKTIME_VALUE', '01/01/1980'],
        ['timestamp above uint32 max', '01/01/2110'],
    ])('returns undefined for %s (%s)', (_label, input) => {
        expect(datetimeToLocktime(input)).toBeUndefined();
    });
});
