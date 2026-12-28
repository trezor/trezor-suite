import { format, getUnixTime, startOfMonth } from 'date-fns';

import { calcTicksFromData, formatDurationStrict } from './date';

describe('Date utils', () => {
    test('format duration strict', () => {
        expect(formatDurationStrict(1)).toBe('1 second');
        expect(formatDurationStrict(3600)).toBe('1 hour');
        expect(formatDurationStrict(14400)).toBe('4 hours');
        expect(formatDurationStrict(86400)).toBe('1 day');
        expect(formatDurationStrict(604800)).toBe('7 days');
        expect(formatDurationStrict(31556926)).toBe('1 year');
        expect(formatDurationStrict(63671184000)).toBe('2019 years'); // jesus was born
        expect(formatDurationStrict(99999999999)).toBe('3171 years');
    });
});

describe(calcTicksFromData.name, () => {
    it('anchors the axis to the current month when there are no datapoints', () => {
        expect(calcTicksFromData([])).toEqual([startOfMonth(new Date())]);
    });

    it('returns monthly ticks spanning the datapoints', () => {
        const ticks = calcTicksFromData([
            { time: getUnixTime(new Date(2025, 0, 15)) },
            { time: getUnixTime(new Date(2025, 2, 15)) },
        ]);

        expect(ticks.map(tick => format(tick, 'yyyy-MM'))).toEqual([
            '2025-01',
            '2025-02',
            '2025-03',
        ]);
    });
});
