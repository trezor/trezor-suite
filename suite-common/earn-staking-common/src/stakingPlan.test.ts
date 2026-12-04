import { assertErr, typeErrorToIssues } from '@evolu/common';

import {
    ComposedStakingStep,
    SignedStakingStep,
    StakingBroadcastResult,
    StakingPlan,
} from './stakingPlan';
import {
    mockComposedStakingStep,
    mockSignedStakingStep,
    mockStakingPlan,
    mockStakingStep,
} from '../mocks';

describe('StakingPlan', () => {
    it('parses a plan unchanged', () => {
        const plan = mockStakingPlan();

        expect(StakingPlan.orThrow(plan)).toEqual(plan);
    });

    it('keeps multi-step plans in order with their payloads', () => {
        const plan = mockStakingPlan({
            operation: 'stake',
            steps: [
                mockStakingStep({ id: 'freeze', kind: 'freeze', awaitConfirmation: true }),
                mockStakingStep({ id: 'vote', kind: 'vote', payload: { votes: 3 } }),
            ],
        });

        expect(StakingPlan.orThrow(plan)).toEqual(plan);
    });

    it('accepts an operation without an amount', () => {
        const plan = mockStakingPlan({ operation: 'claim', amount: null });

        expect(StakingPlan.orThrow(plan)).toEqual(plan);
    });

    it('rejects a plan without steps', () => {
        const result = StakingPlan.fromUnknown({ ...mockStakingPlan(), steps: [] });

        assertErr(result);
        expect(typeErrorToIssues(StakingPlan, result.error)[0].path).toEqual(['steps']);
    });

    it('rejects an unknown key on the plan or a step', () => {
        expect(StakingPlan.fromUnknown({ ...mockStakingPlan(), fee: '1' }).ok).toBe(false);
        expect(
            StakingPlan.fromUnknown({
                ...mockStakingPlan(),
                steps: [{ ...mockStakingStep(), title: 'Stake' }],
            }).ok,
        ).toBe(false);
    });

    it('rejects an unknown step kind', () => {
        const result = StakingPlan.fromUnknown({
            ...mockStakingPlan(),
            steps: [mockStakingStep({ kind: 'teleport' as never })],
        });

        expect(result.ok).toBe(false);
    });

    it('rejects an option value that is not serializable', () => {
        const result = StakingPlan.fromUnknown({
            ...mockStakingPlan(),
            options: { drep: () => 'abstain' },
        });

        expect(result.ok).toBe(false);
    });
});

describe('ComposedStakingStep', () => {
    it('parses a composed step unchanged', () => {
        const composedStep = mockComposedStakingStep();

        expect(ComposedStakingStep.orThrow(composedStep)).toEqual(composedStep);
    });

    it('accepts a solana validity window and an opaque unsigned transaction', () => {
        const composedStep = mockComposedStakingStep({
            validityMs: 24_000,
            unsignedTx: { message: 'AQAB', lastValidBlockHeight: 123 },
        });

        expect(ComposedStakingStep.orThrow(composedStep)).toEqual(composedStep);
    });

    it('rejects a validity window that is not a positive integer', () => {
        expect(
            ComposedStakingStep.fromUnknown(mockComposedStakingStep({ validityMs: 0 })).ok,
        ).toBe(false);
        expect(
            ComposedStakingStep.fromUnknown(mockComposedStakingStep({ validityMs: 1.5 }))
                .ok,
        ).toBe(false);
    });

    it('rejects an output without an address', () => {
        const result = ComposedStakingStep.fromUnknown(
            mockComposedStakingStep({
                outputs: [{ address: '', amount: '1' as never }],
            }),
        );

        assertErr(result);
        expect(typeErrorToIssues(ComposedStakingStep, result.error)[0].path).toEqual(['outputs', 0, 'address']);
    });

    it('rejects an expiry stamped by the adapter', () => {
        const result = ComposedStakingStep.fromUnknown({
            ...mockComposedStakingStep(),
            expiresAt: 1_777_000_000_000,
        });

        expect(result.ok).toBe(false);
    });
});

describe('SignedStakingStep', () => {
    it('parses a signed step unchanged', () => {
        const signedStep = mockSignedStakingStep();

        expect(SignedStakingStep.orThrow(signedStep)).toEqual(signedStep);
    });

    it('rejects an empty serialized transaction', () => {
        expect(SignedStakingStep.fromUnknown({ serializedTx: '' }).ok).toBe(false);
    });
});

describe('StakingBroadcastResult', () => {
    it('takes the txid and strips any other key', () => {
        expect(StakingBroadcastResult.orThrow({ txid: 'tx1', nonce: 5 })).toEqual({
            txid: 'tx1',
        });
    });

    it.each([undefined, null, {}, { txid: '' }, { txid: 5 }])('rejects %p', result => {
        expect(StakingBroadcastResult.fromUnknown(result).ok).toBe(false);
    });
});
