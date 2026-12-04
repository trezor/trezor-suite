import { assertErr, typeErrorToIssues } from '@evolu/common';

import { mockStakingPosition } from '../mocks';
import { StakingAmount } from './stakingAmount';
import { StakingPosition } from './stakingPosition';
import { StakingProviderId } from './stakingProvider';

describe('StakingPosition', () => {
    it('parses a position unchanged', () => {
        const position = mockStakingPosition();

        expect(StakingPosition.orThrow(position)).toEqual(position);
    });

    it('rejects a balance that is not a base-unit string', () => {
        const position = mockStakingPosition();
        const result = StakingPosition.fromUnknown({
            ...position,
            balances: { ...position.balances, staked: '1.5' },
        });

        assertErr(result);
        expect(typeErrorToIssues(StakingPosition, result.error)[0].path).toEqual(['balances', 'staked']);
    });

    it('accepts a warning with its data', () => {
        const position = mockStakingPosition({
            warnings: [
                {
                    code: 'outdated-provider',
                    providerId: StakingProviderId.orThrow('everstake'),
                },
            ],
        });

        expect(StakingPosition.orThrow(position)).toEqual(position);
    });

    it('rejects a warning without its data', () => {
        const result = StakingPosition.fromUnknown({
            ...mockStakingPosition(),
            warnings: [{ code: 'outdated-provider' }],
        });

        assertErr(result);
        expect(typeErrorToIssues(StakingPosition, result.error)[0].path).toEqual(['warnings', 0, 'providerId']);
    });

    it('rejects an unknown warning', () => {
        const result = StakingPosition.fromUnknown({
            ...mockStakingPosition(),
            warnings: [{ code: 'low-balance' }],
        });

        expect(result.ok).toBe(false);
    });

    it('rejects an unknown key on the position or its balances', () => {
        const position = mockStakingPosition();

        expect(StakingPosition.fromUnknown({ ...position, apy: 3 }).ok).toBe(false);
        expect(
            StakingPosition.fromUnknown({
                ...position,
                balances: { ...position.balances, total: '0' },
            }).ok,
        ).toBe(false);
    });

    it('parses a position without details', () => {
        const position = mockStakingPosition({ details: null });

        expect(StakingPosition.orThrow(position)).toEqual(position);
    });

    it('parses a position with Solana stake-account details', () => {
        const position = mockStakingPosition({
            details: {
                kind: 'solana-stake-accounts',
                epoch: 800,
                stakeAccounts: [
                    {
                        status: 'deactivating',
                        stake: StakingAmount.orThrow('2000000000'),
                        rentExemptReserve: StakingAmount.orThrow('2282880'),
                        activationEpoch: 790,
                    },
                ],
            },
        });

        expect(StakingPosition.orThrow(position)).toEqual(position);
    });

    it('rejects a position that leaves out its details', () => {
        const { details: _details, ...position } = mockStakingPosition();
        const result = StakingPosition.fromUnknown(position);

        assertErr(result);
        expect(typeErrorToIssues(StakingPosition, result.error)[0].path).toEqual(['details']);
    });

    it('rejects a negative unlock time', () => {
        const position = mockStakingPosition();
        const result = StakingPosition.fromUnknown({
            ...position,
            unlocks: [{ ...position.unlocks[0], availableAt: -1 }],
        });

        assertErr(result);
        expect(typeErrorToIssues(StakingPosition, result.error)[0].path).toEqual(['unlocks', 0, 'availableAt']);
    });

    it('parses an activation without a known time', () => {
        const position = mockStakingPosition({
            activations: [
                {
                    amount: StakingAmount.orThrow('750000000000000000'),
                    startedAt: null,
                    availableAt: null,
                },
            ],
        });

        expect(StakingPosition.orThrow(position)).toEqual(position);
    });

    it('rejects a position that leaves out its activations', () => {
        const { activations: _activations, ...position } = mockStakingPosition();
        const result = StakingPosition.fromUnknown(position);

        assertErr(result);
        expect(typeErrorToIssues(StakingPosition, result.error)[0].path).toEqual(['activations']);
    });

    it('rejects a negative activation time', () => {
        const result = StakingPosition.fromUnknown({
            ...mockStakingPosition(),
            activations: [
                { amount: StakingAmount.orThrow('1'), startedAt: null, availableAt: -1 },
            ],
        });

        assertErr(result);
        expect(typeErrorToIssues(StakingPosition, result.error)[0].path).toEqual(['activations', 0, 'availableAt']);
    });

    it('rejects a negative activation start', () => {
        const result = StakingPosition.fromUnknown({
            ...mockStakingPosition(),
            activations: [
                { amount: StakingAmount.orThrow('1'), startedAt: -1, availableAt: null },
            ],
        });

        assertErr(result);
        expect(typeErrorToIssues(StakingPosition, result.error)[0].path).toEqual(['activations', 0, 'startedAt']);
    });
});
