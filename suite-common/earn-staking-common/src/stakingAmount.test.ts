import { StakingAmount } from './stakingAmount';

describe('StakingAmount', () => {
    it.each(['0', '1', '1000000000000000000'])('accepts the base-unit amount %s', amount => {
        expect(StakingAmount.orThrow(amount)).toBe(amount);
    });

    it.each(['', '1.5', '-1', '0x10', ' 1', '1e18', '1,000'])('rejects %j', amount => {
        expect(StakingAmount.fromUnknown(amount).ok).toBe(false);
    });

    it('rejects numbers', () => {
        expect(StakingAmount.fromUnknown(1).ok).toBe(false);
    });
});
