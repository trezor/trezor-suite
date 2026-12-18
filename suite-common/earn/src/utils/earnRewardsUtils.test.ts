import { estimateEarnRewards } from './earnRewardsUtils';

// A full year is exact. A shorter period carries the floating-point noise of the power, which the
// callers round away for display.
const toNumber = (rewards: string) => Number(rewards);

describe('estimateEarnRewards', () => {
    it('rates a year by default', () => {
        expect(estimateEarnRewards({ amount: '100', rate: 5 })).toBe('5');
    });

    it('rates a full year exactly, without the noise of a floating-point power', () => {
        expect(estimateEarnRewards({ amount: '1000', rate: 4.1 })).toBe('41');
        expect(estimateEarnRewards({ amount: '1000', rate: 4.1, days: 365 })).toBe('41');
    });

    it('compounds a shorter period', () => {
        const monthly = estimateEarnRewards({ amount: '1000', rate: 5, days: 365 / 12 });
        const weekly = estimateEarnRewards({ amount: '1000', rate: 5, days: 365 / 52 });

        expect(toNumber(monthly)).toBeCloseTo(4.074, 3);
        expect(toNumber(weekly)).toBeCloseTo(0.9387, 4);
    });

    it('answers zero without a rate', () => {
        expect(estimateEarnRewards({ amount: '100', rate: null })).toBe('0');
        expect(estimateEarnRewards({ amount: '100', rate: null, days: 30 })).toBe('0');
    });

    it('answers zero for a zero amount or rate', () => {
        expect(estimateEarnRewards({ amount: '0', rate: 5 })).toBe('0');
        expect(estimateEarnRewards({ amount: '100', rate: 0 })).toBe('0');
    });
});
