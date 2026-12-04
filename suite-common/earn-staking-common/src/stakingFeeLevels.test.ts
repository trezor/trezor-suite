import { assertErr, typeErrorToIssues } from '@evolu/common';

import type { FeeLevel } from '@trezor/connect-common';

import {
    STAKING_FEE_LEVEL_LABELS,
    type StakingFeeLevelLabel,
    StakingCustomFee,
    StakingFeeLevel,
    StakingFeeLevels,
} from './stakingFeeLevels';
import { mockStakingErrorFeeLevel, mockStakingFeeLevels, mockStakingFinalFeeLevel } from '../mocks';

describe('StakingFeeLevel', () => {
    it('parses an ethereum level with its EIP-1559 extras', () => {
        const level = mockStakingFinalFeeLevel({
            extras: {
                estimatedFeeLimit: '220000',
                maxFeePerGas: '30',
                maxPriorityFeePerGas: '1',
            },
        });

        expect(StakingFeeLevel.orThrow(level)).toEqual(level);
    });

    it('parses a solana level with a compute limit', () => {
        const level = mockStakingFinalFeeLevel({
            fee: '5000' as never,
            totalSpent: '1000005000' as never,
            feePerUnit: '50',
            feeLimit: '200000',
            extras: {},
        });

        expect(StakingFeeLevel.orThrow(level)).toEqual(level);
    });

    it('keeps the missing cardano rate and limit as null', () => {
        const level = mockStakingFinalFeeLevel({
            fee: '174345' as never,
            totalSpent: '2174345' as never,
            feePerUnit: null,
            feeLimit: null,
            extras: {},
        });

        expect(StakingFeeLevel.orThrow(level)).toEqual(level);
    });

    it('keeps the tron bandwidth as a numeric extra', () => {
        const level = mockStakingFinalFeeLevel({
            fee: '1100000' as never,
            totalSpent: '1001100000' as never,
            feePerUnit: '1000',
            feeLimit: null,
            extras: { bytes: 283 },
        });

        expect(StakingFeeLevel.orThrow(level)).toEqual(level);
    });

    it('parses an error level with and without a message', () => {
        const withMessage = mockStakingErrorFeeLevel();
        const withoutMessage = mockStakingErrorFeeLevel({ errorMessage: null });

        expect(StakingFeeLevel.orThrow(withMessage)).toEqual(withMessage);
        expect(StakingFeeLevel.orThrow(withoutMessage)).toEqual(withoutMessage);
    });

    it('rejects a fee that is not in base units', () => {
        const result = StakingFeeLevel.fromUnknown(
            mockStakingFinalFeeLevel({ fee: '0.000462' as never }),
        );

        assertErr(result);
        expect(typeErrorToIssues(StakingFeeLevel, result.error)[0].path).toEqual(['fee']);
    });

    it('rejects a level with a bitcoin-only key', () => {
        const result = StakingFeeLevel.fromUnknown({
            ...mockStakingFinalFeeLevel(),
            inputs: [],
        });

        expect(result.ok).toBe(false);
    });

    it('rejects an extra the fee pickers do not read', () => {
        const result = StakingFeeLevel.fromUnknown(
            mockStakingFinalFeeLevel({ extras: { solanaTxMeta: { rentLamports: '0' } } as never }),
        );

        assertErr(result);
        expect(typeErrorToIssues(StakingFeeLevel, result.error)[0].path).toEqual(['extras']);
    });

    it('rejects an extra of the wrong type', () => {
        const result = StakingFeeLevel.fromUnknown(
            mockStakingFinalFeeLevel({ extras: { maxFeePerGas: 30 } as never }),
        );

        assertErr(result);
        expect(typeErrorToIssues(StakingFeeLevel, result.error)[0].path).toEqual(['extras', 'maxFeePerGas']);
    });

    it('rejects a rate or a limit that is not a number', () => {
        const rate = StakingFeeLevel.fromUnknown(mockStakingFinalFeeLevel({ feePerUnit: '' }));
        const limit = StakingFeeLevel.fromUnknown(
            mockStakingFinalFeeLevel({ feeLimit: '1.5' }),
        );

        assertErr(rate);
        expect(typeErrorToIssues(StakingFeeLevel, rate.error)[0].path).toEqual(['feePerUnit']);
        assertErr(limit);
        expect(typeErrorToIssues(StakingFeeLevel, limit.error)[0].path).toEqual(['feeLimit']);
    });
});

describe('StakingFeeLevels', () => {
    it('parses every level a compose can return', () => {
        const feeLevels = mockStakingFeeLevels({ custom: mockStakingErrorFeeLevel() });

        expect(StakingFeeLevels.orThrow(feeLevels)).toEqual(feeLevels);
    });

    it('accepts a single level, as the tron composes return', () => {
        const feeLevels = { normal: mockStakingFinalFeeLevel() };

        expect(StakingFeeLevels.orThrow(feeLevels)).toEqual(feeLevels);
    });

    it('requires a normal level', () => {
        const empty = StakingFeeLevels.fromUnknown({});
        const customOnly = StakingFeeLevels.fromUnknown({ custom: mockStakingFinalFeeLevel() });

        assertErr(empty);
        expect(typeErrorToIssues(StakingFeeLevels, empty.error)[0].path).toEqual(['normal']);
        expect(customOnly.ok).toBe(false);
    });

    it('rejects an unknown label', () => {
        const result = StakingFeeLevels.fromUnknown({ fastest: mockStakingFinalFeeLevel() });

        expect(result.ok).toBe(false);
    });

    it('uses connect labels and leaves out the bitcoin-only economy tier', () => {
        const labels: readonly FeeLevel['label'][] = STAKING_FEE_LEVEL_LABELS;
        const stakingLabel: StakingFeeLevelLabel = 'low';

        expect(labels).toEqual(['low', 'normal', 'high', 'custom']);
        expect(stakingLabel).toBe('low');
        expect(
            StakingFeeLevels.fromUnknown({ economy: mockStakingFinalFeeLevel() }).ok,
        ).toBe(false);
    });
});

describe('StakingCustomFee', () => {
    it('parses the fields the desktop custom fee form fills', () => {
        const customFee = {
            feePerUnit: '25',
            feeLimit: '220000',
            maxFeePerGas: '30',
            maxPriorityFeePerGas: '1',
        };

        expect(StakingCustomFee.orThrow(customFee)).toEqual(customFee);
    });

    it('needs only the rate', () => {
        expect(StakingCustomFee.orThrow({ feePerUnit: '25' })).toEqual({ feePerUnit: '25' });
    });

    it('rejects a rate that is not a number', () => {
        expect(StakingCustomFee.fromUnknown({ feePerUnit: '' }).ok).toBe(false);
        expect(StakingCustomFee.fromUnknown({ feePerUnit: '5 gwei' }).ok).toBe(false);
    });

    it('takes the EIP-1559 pair together or not at all', () => {
        const halfPair = StakingCustomFee.fromUnknown({ feePerUnit: '5', maxFeePerGas: '30' });

        assertErr(halfPair);
        expect(typeErrorToIssues(StakingCustomFee, halfPair.error)[0].path).toEqual(['maxPriorityFeePerGas']);
        expect(
            StakingCustomFee.fromUnknown({ feePerUnit: '5', maxPriorityFeePerGas: '1' })
                .ok,
        ).toBe(false);
    });
});
