import {
    composedStakingStepSchema,
    signedStakingStepSchema,
    stakingBroadcastResultSchema,
    stakingPendingTransactionSchema,
    stakingPlanSchema,
} from './stakingPlan';
import { stakingProviderIdSchema } from './stakingProvider';
import {
    mockComposedStakingStep,
    mockSignedStakingStep,
    mockStakingPendingTransaction,
    mockStakingPlan,
    mockStakingStep,
} from '../mocks';

const everstake = stakingProviderIdSchema.parse('everstake');

describe('stakingPlanSchema', () => {
    it('parses a plan unchanged', () => {
        const plan = mockStakingPlan();

        expect(stakingPlanSchema.parse(plan)).toEqual(plan);
    });

    it('keeps multi-step plans in order with their payloads', () => {
        const plan = mockStakingPlan({
            operation: 'stake',
            steps: [
                mockStakingStep({ id: 'freeze', kind: 'freeze', awaitConfirmation: true }),
                mockStakingStep({ id: 'vote', kind: 'vote', payload: { votes: 3 } }),
            ],
        });

        expect(stakingPlanSchema.parse(plan)).toEqual(plan);
    });

    it('accepts an operation without an amount', () => {
        const plan = mockStakingPlan({ operation: 'claim', amount: null });

        expect(stakingPlanSchema.parse(plan)).toEqual(plan);
    });

    it('rejects a plan without steps', () => {
        const result = stakingPlanSchema.safeParse({ ...mockStakingPlan(), steps: [] });

        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.path).toEqual(['steps']);
    });

    it('rejects an unknown key on the plan or a step', () => {
        expect(stakingPlanSchema.safeParse({ ...mockStakingPlan(), fee: '1' }).success).toBe(false);
        expect(
            stakingPlanSchema.safeParse({
                ...mockStakingPlan(),
                steps: [{ ...mockStakingStep(), title: 'Stake' }],
            }).success,
        ).toBe(false);
    });

    it('rejects an unknown step kind', () => {
        const result = stakingPlanSchema.safeParse({
            ...mockStakingPlan(),
            steps: [mockStakingStep({ kind: 'teleport' as never })],
        });

        expect(result.success).toBe(false);
    });

    it('rejects an option value that is not serializable', () => {
        const result = stakingPlanSchema.safeParse({
            ...mockStakingPlan(),
            options: { drep: () => 'abstain' },
        });

        expect(result.success).toBe(false);
    });

    it('accepts an allocation of amounts by address, as the tron votes are', () => {
        const plan = mockStakingPlan({
            operation: 'vote',
            amount: null,
            options: { votes: { TLuganodes: '3000000', TP2P: '2000000' } as never },
        });

        expect(stakingPlanSchema.parse(plan)).toEqual(plan);
    });

    it('rejects an allocation whose values are not amounts', () => {
        const result = stakingPlanSchema.safeParse({
            ...mockStakingPlan(),
            options: { votes: { TLuganodes: 3 } },
        });

        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.path).toEqual(['options', 'votes']);
    });

    it('names the targets the plan delegates to', () => {
        const plan = mockStakingPlan({
            targets: [{ address: 'pool1everstake', providerId: everstake }],
        });

        expect(stakingPlanSchema.parse(plan)).toEqual(plan);
    });

    it('requires the targets, empty for an operation without one', () => {
        const { targets, ...withoutTargets } = mockStakingPlan();
        const result = stakingPlanSchema.safeParse(withoutTargets);

        expect(targets).toEqual([]);
        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.path).toEqual(['targets']);
    });

    it('rejects a target without an address or a provider', () => {
        const withoutAddress = stakingPlanSchema.safeParse(
            mockStakingPlan({ targets: [{ address: '', providerId: everstake }] }),
        );
        const withoutProvider = stakingPlanSchema.safeParse({
            ...mockStakingPlan(),
            targets: [{ address: 'pool1everstake' }],
        });

        expect(withoutAddress.success).toBe(false);
        expect(withoutAddress.error?.issues[0]?.path).toEqual(['targets', 0, 'address']);
        expect(withoutProvider.success).toBe(false);
        expect(withoutProvider.error?.issues[0]?.path).toEqual(['targets', 0, 'providerId']);
    });
});

describe('composedStakingStepSchema', () => {
    it('parses a composed step unchanged', () => {
        const composedStep = mockComposedStakingStep();

        expect(composedStakingStepSchema.parse(composedStep)).toEqual(composedStep);
    });

    it('accepts a solana validity window and an opaque unsigned transaction', () => {
        const composedStep = mockComposedStakingStep({
            validityMs: 24_000,
            unsignedTx: { message: 'AQAB', lastValidBlockHeight: 123 },
        });

        expect(composedStakingStepSchema.parse(composedStep)).toEqual(composedStep);
    });

    it('rejects a validity window that is not a positive integer', () => {
        expect(
            composedStakingStepSchema.safeParse(mockComposedStakingStep({ validityMs: 0 })).success,
        ).toBe(false);
        expect(
            composedStakingStepSchema.safeParse(mockComposedStakingStep({ validityMs: 1.5 }))
                .success,
        ).toBe(false);
    });

    it('rejects an output without an address', () => {
        const result = composedStakingStepSchema.safeParse(
            mockComposedStakingStep({
                outputs: [{ address: '', amount: '1' as never }],
            }),
        );

        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.path).toEqual(['outputs', 0, 'address']);
    });

    it('rejects an expiry stamped by the adapter', () => {
        const result = composedStakingStepSchema.safeParse({
            ...mockComposedStakingStep(),
            expiresAt: 1_777_000_000_000,
        });

        expect(result.success).toBe(false);
    });
});

describe('signedStakingStepSchema', () => {
    it('parses a signed step without details unchanged', () => {
        const signedStep = mockSignedStakingStep();

        expect(signedStakingStepSchema.parse(signedStep)).toEqual(signedStep);
    });

    it('carries the nonce an ethereum transaction was signed with', () => {
        const signedStep = mockSignedStakingStep({ details: { kind: 'ethereum', nonce: '12' } });

        expect(signedStakingStepSchema.parse(signedStep)).toEqual(signedStep);
    });

    it('carries the txid derived from a signed tron transaction', () => {
        const signedStep = mockSignedStakingStep({ details: { kind: 'tron', txid: 'a1b2' } });

        expect(signedStakingStepSchema.parse(signedStep)).toEqual(signedStep);
    });

    it('requires the details, null when the kit has none', () => {
        const { details, ...withoutDetails } = mockSignedStakingStep();
        const result = signedStakingStepSchema.safeParse(withoutDetails);

        expect(details).toBeNull();
        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.path).toEqual(['details']);
    });

    it('rejects details of an unknown kind or with a nonce that is not a number', () => {
        expect(
            signedStakingStepSchema.safeParse(
                mockSignedStakingStep({ details: { kind: 'solana', slot: 1 } as never }),
            ).success,
        ).toBe(false);
        expect(
            signedStakingStepSchema.safeParse(
                mockSignedStakingStep({ details: { kind: 'ethereum', nonce: '0x0c' } }),
            ).success,
        ).toBe(false);
    });

    it('rejects an empty serialized transaction', () => {
        expect(
            signedStakingStepSchema.safeParse(mockSignedStakingStep({ serializedTx: '' })).success,
        ).toBe(false);
    });
});

describe('stakingPendingTransactionSchema', () => {
    it('keeps a pending transaction as it came, with its network specifics', () => {
        const pendingTransaction = mockStakingPendingTransaction({
            ethereumSpecific: {
                status: -1,
                nonce: 12,
                gasLimit: 220_000,
                gasUsed: 0,
                gasPrice: '1',
            },
        });

        expect(stakingPendingTransactionSchema.parse(pendingTransaction)).toBe(pendingTransaction);
    });

    it.each([
        { name: 'no amount', value: { ...mockStakingPendingTransaction(), amount: 1 } },
        { name: 'no targets', value: { ...mockStakingPendingTransaction(), targets: undefined } },
        { name: 'no details', value: { ...mockStakingPendingTransaction(), details: null } },
        { name: 'a string', value: 'tx1' },
    ])('rejects a value with $name', ({ value }) => {
        expect(stakingPendingTransactionSchema.safeParse(value).success).toBe(false);
    });
});

describe('stakingBroadcastResultSchema', () => {
    it('takes the txid and the pending transaction and strips any other key', () => {
        const pendingTransaction = mockStakingPendingTransaction();

        expect(
            stakingBroadcastResultSchema.parse({ txid: 'tx1', pendingTransaction, nonce: 5 }),
        ).toEqual({ txid: 'tx1', pendingTransaction });
    });

    it('accepts a result without a placeholder', () => {
        expect(
            stakingBroadcastResultSchema.parse({ txid: 'tx1', pendingTransaction: null }),
        ).toEqual({ txid: 'tx1', pendingTransaction: null });
    });

    it.each([
        undefined,
        null,
        {},
        { txid: 'tx1' },
        { txid: '', pendingTransaction: null },
        { txid: 5, pendingTransaction: null },
        { txid: 'tx1', pendingTransaction: 'tx1' },
    ])('rejects %p', result => {
        expect(stakingBroadcastResultSchema.safeParse(result).success).toBe(false);
    });
});
