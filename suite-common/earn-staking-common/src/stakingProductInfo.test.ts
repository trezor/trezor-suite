import { assertErr, typeErrorToIssues } from '@evolu/common';

import { type StakingProductTarget, StakingProductInfo } from './stakingProductInfo';
import { StakingProviderId } from './stakingProvider';
import { mockStakingProductInfo } from '../mocks';

const target: StakingProductTarget = {
    address: 'pool1xflehvzad4wr6rrvf6eea65jst5af0r4k0rh4xvmnqgvkzt3xjt',
    providerId: StakingProviderId.orThrow('everstake'),
    name: 'Everstake',
    rate: 2.06,
    saturation: 62.64,
};

describe('StakingProductInfo', () => {
    it('parses product info unchanged', () => {
        const info = mockStakingProductInfo();

        expect(StakingProductInfo.orThrow(info)).toEqual(info);
    });

    it('accepts unknown rates and periods as null', () => {
        const info = mockStakingProductInfo({
            rate: null,
            entryPeriodDays: null,
            exitPeriodDays: null,
            rewardPeriodDays: null,
            nextRewardAt: null,
            targets: [],
        });

        expect(StakingProductInfo.orThrow(info)).toEqual(info);
    });

    it('requires the reward period', () => {
        const { rewardPeriodDays: _rewardPeriodDays, ...info } = mockStakingProductInfo();
        const result = StakingProductInfo.fromUnknown(info);

        assertErr(result);
        expect(typeErrorToIssues(StakingProductInfo, result.error)[0].path).toEqual(['rewardPeriodDays']);
    });

    it('accepts a zero rate', () => {
        const info = mockStakingProductInfo({ rate: 0 });

        expect(StakingProductInfo.orThrow(info)).toEqual(info);
    });

    it('rejects a negative rate', () => {
        const result = StakingProductInfo.fromUnknown(mockStakingProductInfo({ rate: -0.5 }));

        assertErr(result);
        expect(typeErrorToIssues(StakingProductInfo, result.error)[0].path).toEqual(['rate']);
    });

    it('rejects a negative target rate', () => {
        const result = StakingProductInfo.fromUnknown(
            mockStakingProductInfo({ targets: [{ ...target, rate: -0.5 }] }),
        );

        assertErr(result);
        expect(typeErrorToIssues(StakingProductInfo, result.error)[0].path).toEqual(['targets', 0, 'rate']);
    });

    it('rejects an unknown key', () => {
        const result = StakingProductInfo.fromUnknown({
            ...mockStakingProductInfo(),
            tvl: '1',
        });

        assertErr(result);
        expect(typeErrorToIssues(StakingProductInfo, result.error)[0].message).toContain('is not allowed');
    });

    it('rejects a fractional next reward timestamp', () => {
        const result = StakingProductInfo.fromUnknown({
            ...mockStakingProductInfo(),
            nextRewardAt: 1.5,
        });

        assertErr(result);
        expect(typeErrorToIssues(StakingProductInfo, result.error)[0].path).toEqual(['nextRewardAt']);
    });

    it('accepts a target without a known saturation', () => {
        const info = mockStakingProductInfo({ targets: [{ ...target, saturation: null }] });

        expect(StakingProductInfo.orThrow(info)).toEqual(info);
    });

    it('accepts an oversaturated target', () => {
        const info = mockStakingProductInfo({ targets: [{ ...target, saturation: 104.2 }] });

        expect(StakingProductInfo.orThrow(info)).toEqual(info);
    });

    it('requires every target to state its saturation', () => {
        const { saturation: _saturation, ...targetWithoutSaturation } = target;
        const result = StakingProductInfo.fromUnknown({
            ...mockStakingProductInfo(),
            targets: [targetWithoutSaturation],
        });

        assertErr(result);
        expect(typeErrorToIssues(StakingProductInfo, result.error)[0].path).toEqual(['targets', 0, 'saturation']);
    });

    it('rejects two targets with the same address', () => {
        const result = StakingProductInfo.fromUnknown(
            mockStakingProductInfo({ targets: [target, { ...target, rate: 3.1 }] }),
        );

        assertErr(result);
        expect(typeErrorToIssues(StakingProductInfo, result.error)[0].path).toEqual(['targets']);
    });

    it('rejects a negative saturation', () => {
        const result = StakingProductInfo.fromUnknown(
            mockStakingProductInfo({ targets: [{ ...target, saturation: -1 }] }),
        );

        assertErr(result);
        expect(typeErrorToIssues(StakingProductInfo, result.error)[0].path).toEqual(['targets', 0, 'saturation']);
    });
});
