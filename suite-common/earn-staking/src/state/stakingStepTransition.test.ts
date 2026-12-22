import {
    mockComposedStakingStep,
    mockSignedStakingStep,
    mockStakingErrorFeeLevel,
    mockStakingFeeLevels,
    mockStakingVoteAllocation,
} from '@suite-common/earn-staking-common/mocks';
import { typedObjectKeys } from '@trezor/utils';

import {
    type StakingSessionStep,
    type StakingSessionStepStatus,
    type StakingStepError,
    getStakingStepBase,
} from './stakingSessionStep';
import { type StakingStepEvent, transitionStakingStep } from './stakingStepTransition';
import { mockStakingSessionStep } from '../../mocks';

const attemptId = 'attempt-1';
const composed = mockComposedStakingStep({ validityMs: 24_000 });
const signed = mockSignedStakingStep();
const nonce = { kind: 'ethereum', nonce: '12' } as const;
const signFailed: StakingStepError = { kind: 'sign-failed', code: 'Failure_DataError' };
const confirmationFailed: StakingStepError = { kind: 'confirmation-failed', code: null };

const base = getStakingStepBase(mockStakingSessionStep({ id: 'stake', awaitConfirmation: true }));
const signable = {
    attemptId,
    composed,
    quoteId: attemptId,
    stepOptions: {},
    inputsKey: null,
    feeLevel: 'normal' as const,
    signingStartedAt: 1_000,
    expiresAt: 25_000,
    details: null,
};

const stepsByStatus: Record<StakingSessionStepStatus, StakingSessionStep> = {
    pending: { ...base, status: 'pending', composeAttemptId: attemptId, stepOptions: null },
    composed: {
        ...base,
        status: 'composed',
        composeAttemptId: attemptId,
        composed,
        quoteId: attemptId,
        stepOptions: {},
        inputsKey: null,
    },
    signing: { ...base, status: 'signing', ...signable },
    signed: { ...base, status: 'signed', ...signable, signed },
    broadcasting: { ...base, status: 'broadcasting', ...signable, signed },
    awaiting: { ...base, status: 'awaiting', txid: 'tx1', replacements: [] },
    done: { ...base, status: 'done', txid: 'tx1' },
    failed: { ...base, status: 'failed', txid: 'tx1', error: confirmationFailed },
};

const events: Record<StakingStepEvent['type'], StakingStepEvent> = {
    composing: { type: 'composing', attemptId },
    composed: { type: 'composed', attemptId, composed },
    'compose-failed': {
        type: 'compose-failed',
        attemptId,
        error: { kind: 'compose-failed', code: null },
    },
    'compose-abandoned': { type: 'compose-abandoned', attemptId },
    signing: { type: 'signing', attemptId, feeLevel: 'normal', signingStartedAt: 1_000 },
    'signing-details': { type: 'signing-details', attemptId, details: nonce },
    signed: { type: 'signed', attemptId, signed },
    cancelled: { type: 'cancelled', attemptId },
    'sign-failed': { type: 'sign-failed', attemptId, code: 'Failure_DataError' },
    expired: { type: 'expired', attemptId },
    broadcasting: { type: 'broadcasting', attemptId },
    broadcast: { type: 'broadcast', attemptId, txid: 'tx1' },
    'broadcast-failed': { type: 'broadcast-failed', attemptId, code: null },
    'replacement-broadcast': { type: 'replacement-broadcast', txid: 'tx2', isCancellation: false },
    confirmed: { type: 'confirmed', txid: 'tx1' },
    failed: { type: 'failed', txid: 'tx1', error: confirmationFailed },
};

const acceptedFrom: Record<StakingStepEvent['type'], readonly StakingSessionStepStatus[]> = {
    composing: ['pending', 'composed'],
    composed: ['pending', 'composed'],
    'compose-failed': ['pending', 'composed'],
    'compose-abandoned': ['pending', 'composed'],
    signing: ['composed'],
    'signing-details': ['signing'],
    signed: ['signing'],
    cancelled: ['signing', 'signed'],
    'sign-failed': ['signing'],
    expired: ['signing', 'signed'],
    broadcasting: ['signed'],
    broadcast: ['broadcasting'],
    'broadcast-failed': ['broadcasting'],
    'replacement-broadcast': ['awaiting'],
    confirmed: ['awaiting'],
    failed: ['awaiting'],
};

const accepting = (event: StakingStepEvent) =>
    Object.entries(stepsByStatus)
        .filter(([, step]) => transitionStakingStep(step, event) !== null)
        .map(([status]) => status);

describe('transitionStakingStep', () => {
    it.each(typedObjectKeys(events) as StakingStepEvent['type'][])(
        'accepts %s only from the statuses of the lifecycle table',
        type => {
            expect(accepting(events[type])).toEqual(acceptedFrom[type]);
        },
    );

    it("refuses every outcome of a signing attempt that is not the step's own", () => {
        const otherAttempt = (event: StakingStepEvent) =>
            'attemptId' in event ? { ...event, attemptId: 'attempt-2' } : event;

        (
            [
                'composed',
                'compose-failed',
                'compose-abandoned',
                'signing-details',
                'signed',
                'cancelled',
                'sign-failed',
                'expired',
                'broadcasting',
                'broadcast',
                'broadcast-failed',
            ] as const
        ).forEach(type => {
            expect(accepting(otherAttempt(events[type]))).toEqual([]);
        });
    });

    it('records a compose attempt and takes a result only before any attempt or from that one', () => {
        const unrecorded = { ...stepsByStatus.pending, composeAttemptId: null };

        expect(transitionStakingStep(unrecorded, events.composing)).toEqual(stepsByStatus.pending);
        expect(transitionStakingStep(unrecorded, events.composed)).toEqual(stepsByStatus.composed);
        expect(
            transitionStakingStep(stepsByStatus.composed, {
                type: 'composing',
                attemptId: 'attempt-2',
            }),
        ).toEqual({ ...stepsByStatus.composed, composeAttemptId: 'attempt-2' });
    });

    it('keeps the step options the compose was given, none by default', () => {
        const votes = mockStakingVoteAllocation({ TLuganodes: '3000000' });
        const composedWithVotes = transitionStakingStep(stepsByStatus.pending, {
            type: 'composed',
            attemptId,
            composed,
            stepOptions: { votes },
        });

        expect(composedWithVotes).toEqual({ ...stepsByStatus.composed, stepOptions: { votes } });
        expect(transitionStakingStep(stepsByStatus.pending, events.composed)).toMatchObject({
            stepOptions: {},
            inputsKey: null,
        });

        if (composedWithVotes === null) throw new Error('Expected a composed step');

        expect(transitionStakingStep(composedWithVotes, events.signing)).toMatchObject({
            status: 'signing',
            stepOptions: { votes },
        });
    });

    it('composes with a clean error and recomposes in place', () => {
        const failed = { ...stepsByStatus.pending, error: signFailed };

        expect(transitionStakingStep(failed, events.composed)).toEqual({
            ...stepsByStatus.composed,
            error: null,
        });
    });

    it('takes the review of a composed transaction over the one the plan predicted', () => {
        const splitComposed = mockComposedStakingStep({ review: 'device-only' });
        const deviceOnly = transitionStakingStep(stepsByStatus.pending, {
            ...events.composed,
            composed: splitComposed,
        } as StakingStepEvent);

        if (deviceOnly === null) {
            throw new Error('The composed step was refused.');
        }

        expect(deviceOnly).toMatchObject({ status: 'composed', review: 'device-only' });
        // A composed step that names no review keeps the step's.
        expect(transitionStakingStep(deviceOnly, events.composed)).toMatchObject({
            review: 'device-only',
        });
        expect(transitionStakingStep(stepsByStatus.pending, events.composed)).toMatchObject({
            review: base.review,
        });
    });

    it('stops waiting for an abandoned compose attempt, keeping what the step holds', () => {
        const recomposing = transitionStakingStep(stepsByStatus.composed, {
            type: 'composing',
            attemptId: 'attempt-2',
        });

        expect(transitionStakingStep(stepsByStatus.pending, events['compose-abandoned'])).toEqual({
            ...stepsByStatus.pending,
            composeAttemptId: null,
        });
        expect(
            recomposing === null
                ? null
                : transitionStakingStep(recomposing, {
                      type: 'compose-abandoned',
                      attemptId: 'attempt-2',
                  }),
        ).toEqual(stepsByStatus.composed);
    });

    it('keeps a compose failure on the step and drops stale levels', () => {
        expect(transitionStakingStep(stepsByStatus.composed, events['compose-failed'])).toEqual({
            ...stepsByStatus.pending,
            stepOptions: {},
            error: { kind: 'compose-failed', code: null },
        });
    });

    it('keeps the options of the last quote through failed composes', () => {
        const votes = mockStakingVoteAllocation({ TLuganodes: '3000000' });
        const composedWithVotes = transitionStakingStep(stepsByStatus.pending, {
            ...events.composed,
            stepOptions: { votes },
        } as StakingStepEvent);

        if (composedWithVotes === null) throw new Error('The composed step was refused.');

        const failed = transitionStakingStep(composedWithVotes, events['compose-failed']);
        const signing = transitionStakingStep(composedWithVotes, events.signing);

        expect(failed).toMatchObject({ status: 'pending', stepOptions: { votes } });
        expect(
            failed === null ? null : transitionStakingStep(failed, events['compose-failed']),
        ).toMatchObject({ status: 'pending', stepOptions: { votes } });
        expect(
            signing === null
                ? null
                : transitionStakingStep(signing, {
                      type: 'sign-failed',
                      attemptId,
                      code: 'composed-step-stale',
                      isAccountStale: true,
                  }),
        ).toMatchObject({ status: 'pending', stepOptions: { votes } });
    });

    it('starts signing only at a final level, with the attempt and the deadline', () => {
        const noDeadline = {
            ...stepsByStatus.composed,
            composed: mockComposedStakingStep({ validityMs: null }),
        };
        const errorLevel = {
            ...stepsByStatus.composed,
            composed: mockComposedStakingStep({
                feeLevels: mockStakingFeeLevels({ high: mockStakingErrorFeeLevel() }),
            }),
        };

        expect(transitionStakingStep(stepsByStatus.composed, events.signing)).toEqual(
            stepsByStatus.signing,
        );
        expect(transitionStakingStep(noDeadline, events.signing)).toMatchObject({
            expiresAt: null,
        });
        expect(
            transitionStakingStep(errorLevel, { ...events.signing, feeLevel: 'high' } as never),
        ).toBeNull();
        expect(
            transitionStakingStep(errorLevel, { ...events.signing, feeLevel: 'custom' } as never),
        ).toBeNull();
    });

    it('keeps the inputs key of the compose through signing, a cancel and a failed push', () => {
        const composedWithKey = transitionStakingStep(stepsByStatus.pending, {
            type: 'composed',
            attemptId,
            composed,
            inputsKey: 'fee-25',
        });
        const signing =
            composedWithKey === null
                ? null
                : transitionStakingStep(composedWithKey, events.signing);
        const cancelled =
            signing === null ? null : transitionStakingStep(signing, events.cancelled);

        expect(composedWithKey).toMatchObject({ status: 'composed', inputsKey: 'fee-25' });
        expect(signing).toMatchObject({ status: 'signing', inputsKey: 'fee-25' });
        expect(cancelled).toMatchObject({ status: 'composed', inputsKey: 'fee-25' });
        expect(transitionStakingStep(stepsByStatus.pending, events.composed)).toMatchObject({
            inputsKey: null,
        });
    });

    it('names the quote by the compose that produced it, until a newer one lands', () => {
        const recomposing = transitionStakingStep(stepsByStatus.composed, {
            type: 'composing',
            attemptId: 'attempt-2',
        });
        const recomposed =
            recomposing === null
                ? null
                : transitionStakingStep(recomposing, {
                      type: 'composed',
                      attemptId: 'attempt-2',
                      composed,
                  });

        expect(recomposing).toMatchObject({ composeAttemptId: 'attempt-2', quoteId: attemptId });
        expect(recomposed).toMatchObject({ status: 'composed', quoteId: 'attempt-2' });
        expect(transitionStakingStep(stepsByStatus.signed, events.cancelled)).toMatchObject({
            status: 'composed',
            quoteId: attemptId,
        });
    });

    it('keeps the signing details the kit reported before the device prompt', () => {
        const signing = transitionStakingStep(stepsByStatus.signing, events['signing-details']);

        expect(signing).toMatchObject({ status: 'signing', details: nonce });
        expect(
            signing === null ? null : transitionStakingStep(signing, events.signed),
        ).toMatchObject({ status: 'signed', details: nonce });
        expect(
            signing === null
                ? null
                : transitionStakingStep(signing, {
                      type: 'signed',
                      attemptId,
                      signed: mockSignedStakingStep({ details: { kind: 'ethereum', nonce: '13' } }),
                  }),
        ).toMatchObject({ details: { kind: 'ethereum', nonce: '13' } });
        expect(
            signing === null ? null : transitionStakingStep(signing, events.cancelled),
        ).not.toHaveProperty('details');
    });

    it('carries the attempt, the composed data and the signature forward', () => {
        expect(transitionStakingStep(stepsByStatus.signing, events.signed)).toEqual(
            stepsByStatus.signed,
        );
        expect(transitionStakingStep(stepsByStatus.signed, events.broadcasting)).toEqual(
            stepsByStatus.broadcasting,
        );
    });

    it('returns an attempt to composed with the error of its outcome', () => {
        const composedAgain = (error: StakingStepError | null) => ({
            ...stepsByStatus.composed,
            composeAttemptId: null,
            error,
        });

        expect(transitionStakingStep(stepsByStatus.signing, events.cancelled)).toEqual(
            composedAgain(null),
        );
        expect(transitionStakingStep(stepsByStatus.signing, events['sign-failed'])).toEqual(
            composedAgain(signFailed),
        );
        expect(transitionStakingStep(stepsByStatus.signed, events.expired)).toEqual(
            composedAgain({ kind: 'expired', code: null }),
        );
    });

    it('drops the composed data of a step the chain moved away from, to compose it again', () => {
        expect(
            transitionStakingStep(stepsByStatus.signing, {
                type: 'sign-failed',
                attemptId,
                code: 'composed-step-stale',
                isAccountStale: true,
            }),
        ).toEqual({
            ...base,
            status: 'pending',
            composeAttemptId: null,
            stepOptions: {},
            error: { kind: 'sign-failed', code: 'composed-step-stale', isAccountStale: true },
        });
    });

    it('keeps the signature after a failed broadcast and clears the error on the next one', () => {
        const failedBroadcast = transitionStakingStep(
            stepsByStatus.broadcasting,
            events['broadcast-failed'],
        );

        expect(failedBroadcast).toEqual({
            ...stepsByStatus.signed,
            error: { kind: 'broadcast-failed', code: null },
        });
        expect(transitionStakingStep(failedBroadcast as never, events.broadcasting)).toEqual(
            stepsByStatus.broadcasting,
        );
    });

    it('drops the signature of a broadcast the account no longer allows, marked stale', () => {
        expect(
            transitionStakingStep(stepsByStatus.broadcasting, {
                type: 'broadcast-failed',
                attemptId,
                code: 'composed-step-stale',
                isAccountStale: true,
            }),
        ).toEqual({
            ...base,
            status: 'pending',
            composeAttemptId: null,
            stepOptions: {},
            error: { kind: 'broadcast-failed', code: 'composed-step-stale', isAccountStale: true },
        });
    });

    it('awaits confirmation only when the step asks for it', () => {
        const noWait = { ...stepsByStatus.broadcasting, awaitConfirmation: false };

        expect(transitionStakingStep(stepsByStatus.broadcasting, events.broadcast)).toEqual(
            stepsByStatus.awaiting,
        );
        expect(transitionStakingStep(noWait, events.broadcast)).toEqual({
            ...stepsByStatus.done,
            awaitConfirmation: false,
        });
    });

    it('keeps the signed EVM nonce to recognize a replacement after the original disappears', () => {
        const broadcasting = {
            ...base,
            ...signable,
            status: 'broadcasting',
            details: nonce,
            signed,
        } as const;
        const awaiting = transitionStakingStep(broadcasting, events.broadcast);

        expect(awaiting).toEqual({ ...stepsByStatus.awaiting, nonce: 12 });
    });

    it('keeps every replacement once and settles on the transaction that mined', () => {
        const bumped = transitionStakingStep(
            stepsByStatus.awaiting,
            events['replacement-broadcast'],
        );
        const cancelled = transitionStakingStep(stepsByStatus.awaiting, {
            type: 'replacement-broadcast',
            txid: 'tx1c',
            isCancellation: true,
        });

        expect(bumped).toEqual({
            ...stepsByStatus.awaiting,
            replacements: [{ txid: 'tx2', isCancellation: false }],
        });
        expect(transitionStakingStep(bumped as never, events['replacement-broadcast'])).toBeNull();
        expect(transitionStakingStep(stepsByStatus.awaiting, events.confirmed)).toEqual(
            stepsByStatus.done,
        );
        expect(transitionStakingStep(bumped as never, { type: 'confirmed', txid: 'tx2' })).toEqual({
            ...stepsByStatus.done,
            txid: 'tx2',
        });
        expect(transitionStakingStep(stepsByStatus.awaiting, events.failed)).toEqual(
            stepsByStatus.failed,
        );
        expect(
            transitionStakingStep(cancelled as never, { type: 'confirmed', txid: 'tx1c' }),
        ).toBeNull();
        expect(
            transitionStakingStep(cancelled as never, {
                type: 'failed',
                txid: 'tx1c',
                error: { kind: 'replaced', code: null },
            }),
        ).toEqual({
            ...stepsByStatus.failed,
            txid: 'tx1c',
            error: { kind: 'replaced', code: null },
        });
        expect(
            transitionStakingStep(stepsByStatus.awaiting, { type: 'confirmed', txid: 'tx9' }),
        ).toBeNull();
    });
});
