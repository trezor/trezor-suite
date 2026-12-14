import { formatValue } from './format';

describe('formatValue', () => {
    it('shows a dash for a metric that was not measured', () => {
        expect(formatValue(null)).toBe('—');
        expect(formatValue(undefined)).toBe('—');
    });

    it('rounds small numbers to one decimal and large ones to whole units', () => {
        expect(formatValue(12.345)).toBe('12.3');
        expect(formatValue(611.4)).toBe((611).toLocaleString());
    });
});
