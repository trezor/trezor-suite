import type {
    ComposedStakingStep,
    SignedStakingStep,
    SignedStakingStepDetails,
    StakingFeeLevelLabel,
    StakingOperationOptions,
    StakingStepKind,
    StakingStepReview,
} from '@suite-common/earn-staking-common';

export const STAKING_STEP_ERROR_KINDS = [
    'compose-failed',
    'sign-failed',
    'broadcast-failed',
    'expired',
    'confirmation-failed',
    'replaced',
] as const;

export type StakingStepErrorKind = (typeof STAKING_STEP_ERROR_KINDS)[number];

export type StakingStepError = {
    kind: StakingStepErrorKind;
    code: string | null;
    // The chain moved away from what the step was prepared for, so its plan may be stale too.
    isAccountStale?: true;
};

export type StakingStepTransaction = {
    txid: string;
    isCancellation: boolean;
};

export type StakingSessionStepBase = {
    id: string;
    kind: StakingStepKind;
    awaitConfirmation: boolean;
    review: StakingStepReview;
    error: StakingStepError | null;
};

type StakingComposedStep = {
    composed: ComposedStakingStep;
    quoteId: string;
    stepOptions: StakingOperationOptions;
    // The caller's key for the inputs the step was composed with, so every observer
    // of the session can tell whether the composed step reflects its own inputs.
    inputsKey: string | null;
};

/** The signing the user reviewed, which a broadcast or a cancel must still find on the step. */
export type StakingSigningAttempt = {
    sessionId: string;
    stepId: string;
    attemptId: string;
};

type StakingSignableStep = StakingComposedStep & {
    attemptId: string;
    feeLevel: StakingFeeLevelLabel;
    signingStartedAt: number;
    expiresAt: number | null;
    details: SignedStakingStepDetails | null;
};

export type StakingSessionStep = StakingSessionStepBase &
    (
        | {
              status: 'pending';
              composeAttemptId: string | null;
              stepOptions: StakingOperationOptions | null;
          }
        | ({ status: 'composed'; composeAttemptId: string | null } & StakingComposedStep)
        | ({ status: 'signing' } & StakingSignableStep)
        | ({ status: 'signed'; signed: SignedStakingStep } & StakingSignableStep)
        | ({ status: 'broadcasting'; signed: SignedStakingStep } & StakingSignableStep)
        | {
              status: 'awaiting';
              txid: string;
              nonce?: number;
              replacements: readonly StakingStepTransaction[];
          }
        | { status: 'done'; txid: string | null }
        | { status: 'failed'; txid: string }
    );

export type StakingSessionStepStatus = StakingSessionStep['status'];

export type StakingReviewStep = Extract<
    StakingSessionStep,
    { status: 'signing' | 'signed' | 'broadcasting' }
>;

export const STAKING_ACTIVE_STEP_STATUSES: readonly StakingSessionStepStatus[] = [
    'signing',
    'signed',
    'broadcasting',
    'awaiting',
];

export const STAKING_IN_FLIGHT_STEP_STATUSES: readonly StakingSessionStepStatus[] = [
    'signing',
    'broadcasting',
];

export const isStakingReviewStep = (step: StakingSessionStep): step is StakingReviewStep =>
    step.status === 'signing' || step.status === 'signed' || step.status === 'broadcasting';

export type StakingAwaitingStep = Extract<StakingSessionStep, { status: 'awaiting' }>;

// The broadcast transaction first, then every replacement in broadcast order.
export const getStakingStepTransactions = (
    step: StakingAwaitingStep,
): readonly StakingStepTransaction[] => [
    { txid: step.txid, isCancellation: false },
    ...step.replacements,
];

export const getStakingStepBase = (step: StakingSessionStep): StakingSessionStepBase => ({
    id: step.id,
    kind: step.kind,
    awaitConfirmation: step.awaitConfirmation,
    review: step.review,
    error: step.error,
});
