import { assertErr, typeErrorToIssues } from '@evolu/common';

import { mockStakingProductDescriptor } from '../mocks';
import { StakingAssetSymbol } from './stakingProductAsset';
import { StakingProductDescriptor } from './stakingProductDescriptor';
import { StakingProviderId } from './stakingProvider';

const polygonToken = {
    kind: 'token',
    symbol: StakingAssetSymbol.orThrow('pol'),
    contract: '0x455e53cbb86018ac2b8092fdcd39d8444affc3f6',
} as const;

describe('StakingProductDescriptor', () => {
    it('parses a descriptor unchanged', () => {
        const descriptor = mockStakingProductDescriptor();

        expect(StakingProductDescriptor.orThrow(descriptor)).toEqual(descriptor);
    });

    it('parses a token product whose id carries the token symbol', () => {
        const descriptor = mockStakingProductDescriptor({ asset: polygonToken, type: 'native' });

        expect(descriptor.id).toBe('eth:pol:everstake:native');
        expect(StakingProductDescriptor.orThrow(descriptor)).toEqual(descriptor);
    });

    it('rejects an id that does not match the asset', () => {
        const result = StakingProductDescriptor.fromUnknown({
            ...mockStakingProductDescriptor(),
            asset: polygonToken,
        });

        assertErr(result);
        expect(typeErrorToIssues(StakingProductDescriptor, result.error)[0].path).toEqual(['id']);
    });

    it('rejects an id that does not match symbol, provider and type', () => {
        const descriptor = mockStakingProductDescriptor();
        const result = StakingProductDescriptor.fromUnknown({
            ...descriptor,
            type: 'liquid',
        });

        assertErr(result);
        expect(typeErrorToIssues(StakingProductDescriptor, result.error)[0].path).toEqual(['id']);
    });

    it('rejects a limit that is not a base-unit string', () => {
        const descriptor = mockStakingProductDescriptor();
        const result = StakingProductDescriptor.fromUnknown({
            ...descriptor,
            limits: { ...descriptor.limits, minStakeAmount: 1 },
        });

        assertErr(result);
        expect(typeErrorToIssues(StakingProductDescriptor, result.error)[0].path).toEqual(['limits', 'minStakeAmount']);
    });

    it('rejects a consent key outside the staking namespace', () => {
        const result = StakingProductDescriptor.fromUnknown({
            ...mockStakingProductDescriptor(),
            consentKey: 'yield:everstake',
        });

        expect(result.ok).toBe(false);
    });

    it('parses a product without operations and without a consent key', () => {
        const descriptor = mockStakingProductDescriptor({
            providerId: StakingProviderId.orThrow('external'),
            type: 'native',
            operations: [],
            consentKey: null,
        });

        expect(StakingProductDescriptor.orThrow(descriptor)).toEqual(descriptor);
    });

    it('parses a product with operations but without staking and without a consent key', () => {
        const descriptor = mockStakingProductDescriptor({
            providerId: StakingProviderId.orThrow('external'),
            type: 'native',
            operations: ['unstake', 'claim', 'vote'],
            consentKey: null,
        });

        expect(StakingProductDescriptor.orThrow(descriptor)).toEqual(descriptor);
    });

    it.each(['stake', 'redelegate'] as const)(
        'rejects a product that offers %s without a consent key',
        operation => {
            const result = StakingProductDescriptor.fromUnknown(
                mockStakingProductDescriptor({ operations: [operation], consentKey: null }),
            );

            assertErr(result);
            expect(typeErrorToIssues(StakingProductDescriptor, result.error)[0].path).toEqual(['consentKey']);
        },
    );

    it('parses a platform that manages a subset of the product operations', () => {
        const descriptor = mockStakingProductDescriptor({
            platforms: {
                desktop: { access: 'manage' },
                mobile: { access: 'manage', operations: ['stake', 'unstake'] },
            },
        });

        expect(StakingProductDescriptor.orThrow(descriptor)).toEqual(descriptor);
    });

    it.each([
        {
            name: 'an operation the product does not offer',
            descriptor: mockStakingProductDescriptor({
                platforms: {
                    desktop: { access: 'manage', operations: ['stake', 'claim'] },
                    mobile: { access: 'read-only' },
                },
            }),
        },
        {
            name: 'stake on a product without operations or a consent key',
            descriptor: mockStakingProductDescriptor({
                providerId: StakingProviderId.orThrow('external'),
                type: 'native',
                operations: [],
                consentKey: null,
                platforms: {
                    desktop: { access: 'manage', operations: ['stake'] },
                    mobile: { access: 'read-only' },
                },
            }),
        },
    ])('rejects a platform that manages $name', ({ descriptor }) => {
        const result = StakingProductDescriptor.fromUnknown(descriptor);

        assertErr(result);
        expect(typeErrorToIssues(StakingProductDescriptor, result.error)[0].path).toEqual(['platforms']);
    });

    it('requires every product to say whether it counts in account totals', () => {
        const { isCountedInAccountTotals: _isCounted, ...descriptor } =
            mockStakingProductDescriptor();
        const result = StakingProductDescriptor.fromUnknown(descriptor);

        assertErr(result);
        expect(typeErrorToIssues(StakingProductDescriptor, result.error)[0].path).toEqual(['isCountedInAccountTotals']);
    });

    it('parses a product left out of account totals', () => {
        const descriptor = mockStakingProductDescriptor({ isCountedInAccountTotals: false });

        expect(StakingProductDescriptor.orThrow(descriptor)).toEqual(descriptor);
    });

    it('rejects an unknown operation', () => {
        const result = StakingProductDescriptor.fromUnknown({
            ...mockStakingProductDescriptor(),
            operations: ['stake', 'borrow'],
        });

        expect(result.ok).toBe(false);
    });

    it('rejects a descriptor with an unknown key', () => {
        const result = StakingProductDescriptor.fromUnknown({
            ...mockStakingProductDescriptor(),
            minimumStake: '1',
        });

        assertErr(result);
        expect(typeErrorToIssues(StakingProductDescriptor, result.error)[0].message).toContain('is not allowed');
    });

    it('rejects a message system feature for an unknown operation', () => {
        const result = StakingProductDescriptor.fromUnknown({
            ...mockStakingProductDescriptor(),
            messageSystemFeatures: { borrow: 'eth.staking.borrow' },
        });

        expect(result.ok).toBe(false);
    });

    it('requires every product to say how its rewards are paid', () => {
        const { rewardsKind: _rewardsKind, ...descriptor } = mockStakingProductDescriptor();
        const result = StakingProductDescriptor.fromUnknown(descriptor);

        assertErr(result);
        expect(typeErrorToIssues(StakingProductDescriptor, result.error)[0].path).toEqual(['rewardsKind']);
    });

    it('rejects an unknown rewards kind', () => {
        const result = StakingProductDescriptor.fromUnknown({
            ...mockStakingProductDescriptor(),
            rewardsKind: 'liquid',
        });

        assertErr(result);
        expect(typeErrorToIssues(StakingProductDescriptor, result.error)[0].path).toEqual(['rewardsKind']);
    });

    it('requires the registration deposit among the limits', () => {
        const { registrationDeposit: _deposit, ...limits } = mockStakingProductDescriptor().limits;
        const result = StakingProductDescriptor.fromUnknown({
            ...mockStakingProductDescriptor(),
            limits,
        });

        assertErr(result);
        expect(typeErrorToIssues(StakingProductDescriptor, result.error)[0].path).toEqual(['limits', 'registrationDeposit']);
    });

    it('parses a minimum firmware for an operation the product offers', () => {
        const descriptor = mockStakingProductDescriptor({ minFirmware: { withdraw: '2.12.2' } });

        expect(StakingProductDescriptor.orThrow(descriptor)).toEqual(descriptor);
    });

    it('rejects a minimum firmware for an operation the product does not offer', () => {
        const result = StakingProductDescriptor.fromUnknown(
            mockStakingProductDescriptor({ minFirmware: { claim: '2.12.2' } }),
        );

        assertErr(result);
        expect(typeErrorToIssues(StakingProductDescriptor, result.error)[0].path).toEqual(['minFirmware']);
    });

    it.each(['2.12', '2.12.2-beta', 'v2.12.2', ''])('rejects the minimum firmware %p', version => {
        const result = StakingProductDescriptor.fromUnknown({
            ...mockStakingProductDescriptor(),
            minFirmware: { withdraw: version },
        });

        assertErr(result);
        expect(typeErrorToIssues(StakingProductDescriptor, result.error)[0].path).toEqual(['minFirmware', 'withdraw']);
    });

    it('requires every product to list its minimum firmware', () => {
        const { minFirmware: _minFirmware, ...descriptor } = mockStakingProductDescriptor();
        const result = StakingProductDescriptor.fromUnknown(descriptor);

        assertErr(result);
        expect(typeErrorToIssues(StakingProductDescriptor, result.error)[0].path).toEqual(['minFirmware']);
    });
});
