import type { UnknownAction } from '@reduxjs/toolkit';

const attemptId = 'attempt-1';

import {
    mockComposedStakingStep,
    mockSignedStakingStep,
    mockStakingPlan,
    mockStakingStep,
} from '@suite-common/earn-staking-common/mocks';
import { accountsActions } from '@suite-common/wallet-core';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type StakingStepError, getStakingStepBase } from './stakingSessionStep';
import {
    type StakingSessionsState,
    stakingSessionsActions as actions,
    stakingSessionsInitialState,
    stakingSessionsReducer,
} from './stakingSessionsReducer';
import { mockStakingSession, mockStakingSessionStep } from '../../mocks';

const plan = mockStakingPlan({
    operation: 'stake',
    steps: [
        mockStakingStep({ id: 'freeze', kind: 'freeze', awaitConfirmation: true }),
        mockStakingStep({ id: 'vote', kind: 'vote' }),
    ],
});
const session = mockStakingSession({ plan });
const { key: sessionKey } = session;
const stepBase = getStakingStepBase(
    mockStakingSessionStep({ id: 'freeze', kind: 'freeze', awaitConfirmation: true }),
);
const voteBase = getStakingStepBase(mockStakingSessionStep({ id: 'vote', kind: 'vote' }));
const freeze = { sessionKey, stepId: 'freeze' };
const vote = { sessionKey, stepId: 'vote' };
const composed = mockComposedStakingStep();
const signed = mockSignedStakingStep();
const signingStartedAt = 1_777_000_000_000;
const signFailed: StakingStepError = { kind: 'sign-failed', code: 'Failure_DataError' };
const expired: StakingStepError = { kind: 'expired', code: null };
const broadcastFailed: StakingStepError = { kind: 'broadcast-failed', code: null };

const reduce = (state: StakingSessionsState, ...actionList: UnknownAction[]) =>
    actionList.reduce(stakingSessionsReducer, state);

const started = reduce(stakingSessionsInitialState, actions.sessionStarted({ session }));
const composedFreeze = reduce(started, actions.stepComposed({ ...freeze, attemptId, composed }));
const signingFreeze = reduce(
    composedFreeze,
    actions.stepSigning({ ...freeze, attemptId, feeLevel: 'normal', signingStartedAt }),
);
const signedFreeze = reduce(signingFreeze, actions.stepSigned({ ...freeze, attemptId, signed }));
const broadcastingFreeze = reduce(signedFreeze, actions.stepBroadcasting({ ...freeze, attemptId }));
const awaitingFreeze = reduce(
    broadcastingFreeze,
    actions.stepBroadcast({ ...freeze, attemptId, txid: 'tx1' }),
);
const doneFreeze = reduce(awaitingFreeze, actions.stepConfirmed({ ...freeze, txid: 'tx1' }));
const broadcastingVote = reduce(
    doneFreeze,
    actions.stepComposed({ ...vote, attemptId, composed }),
    actions.stepSigning({ ...vote, attemptId, feeLevel: 'normal', signingStartedAt }),
    actions.stepSigned({ ...vote, attemptId, signed }),
    actions.stepBroadcasting({ ...vote, attemptId }),
);

const getStep = (state: StakingSessionsState, stepId: string) =>
    state[sessionKey]?.steps.find(step => step.id === stepId);

describe('stakingSessionsReducer', () => {
    it('starts empty', () => {
        expect(stakingSessionsReducer(undefined, { type: 'init' })).toEqual({});
    });

    describe('sessionStarted', () => {
        it('stores the session with every step pending', () => {
            expect(started[sessionKey]).toBe(session);
            expect(session.steps.map(step => step.status)).toEqual(['pending', 'pending']);
        });

        it('replaces a session with the same key while no step is active', () => {
            const replacement = mockStakingSession({ plan, id: 'session-2' });

            expect(
                reduce(composedFreeze, actions.sessionStarted({ session: replacement }))[
                    sessionKey
                ],
            ).toBe(replacement);
        });

        it('replaces a complete session', () => {
            const complete = reduce(
                broadcastingVote,
                actions.stepBroadcast({ ...vote, attemptId, txid: 'tx2' }),
            );
            const replacement = mockStakingSession({ plan, id: 'session-2' });

            expect(
                reduce(complete, actions.sessionStarted({ session: replacement }))[sessionKey],
            ).toBe(replacement);
        });

        it.each([
            ['signing', signingFreeze],
            ['signed', signedFreeze],
            ['broadcasting', broadcastingFreeze],
            ['awaiting', awaitingFreeze],
            ['done step before a pending one', doneFreeze],
            [
                'done step before a composed one',
                reduce(doneFreeze, actions.stepComposed({ ...vote, attemptId, composed })),
            ],
        ])('refuses to replace a session with a %s step', (_status, state) => {
            const replacement = mockStakingSession({ plan, id: 'session-2' });

            expect(reduce(state, actions.sessionStarted({ session: replacement }))).toBe(state);
        });
    });

    describe('stepComposed', () => {
        it('composes a pending step', () => {
            expect(getStep(composedFreeze, 'freeze')).toEqual({
                ...stepBase,
                status: 'composed',
                composeAttemptId: attemptId,
                composed,
                quoteId: attemptId,
                stepOptions: {},
                inputsKey: null,
            });
            expect(getStep(composedFreeze, 'vote')).toBe(session.steps[1]);
        });

        it('recomposes a composed step and clears its error', () => {
            const failed = reduce(
                signingFreeze,
                actions.stepSignFailed({ ...freeze, attemptId, code: 'Failure_DataError' }),
            );
            const recomposed = mockComposedStakingStep({ validityMs: 24_000 });
            const state = reduce(
                failed,
                actions.stepComposed({ ...freeze, attemptId, composed: recomposed }),
            );

            expect(getStep(state, 'freeze')).toMatchObject({
                status: 'composed',
                composed: recomposed,
                error: null,
            });
        });

        it('ignores a step that is past composing', () => {
            expect(
                reduce(signingFreeze, actions.stepComposed({ ...freeze, attemptId, composed })),
            ).toBe(signingFreeze);
        });

        it('ignores an unknown step or session', () => {
            expect(
                reduce(
                    started,
                    actions.stepComposed({ sessionKey, stepId: 'claim', attemptId, composed }),
                ),
            ).toBe(started);
            expect(
                reduce(
                    started,
                    actions.stepComposed({
                        ...freeze,
                        attemptId,
                        sessionKey: 'other' as never,
                        composed,
                    }),
                ),
            ).toBe(started);
        });
    });

    describe('stepComposeFailed', () => {
        const composeFailed: StakingStepError = { kind: 'compose-failed', code: null };

        it('keeps a pending step pending with the error', () => {
            const state = reduce(
                started,
                actions.stepComposeFailed({ ...freeze, attemptId, error: composeFailed }),
            );

            expect(getStep(state, 'freeze')).toEqual({
                ...stepBase,
                status: 'pending',
                composeAttemptId: attemptId,
                stepOptions: null,
                error: composeFailed,
            });
        });

        it('drops the previous fee levels of a composed step, keeping its options', () => {
            const state = reduce(
                composedFreeze,
                actions.stepComposeFailed({ ...freeze, attemptId, error: composeFailed }),
            );

            expect(getStep(state, 'freeze')).toEqual({
                ...stepBase,
                status: 'pending',
                composeAttemptId: attemptId,
                stepOptions: {},
                error: composeFailed,
            });
        });
    });

    describe('stepSigning', () => {
        it('starts signing without a deadline when the step does not expire', () => {
            expect(getStep(signingFreeze, 'freeze')).toEqual({
                ...stepBase,
                status: 'signing',
                attemptId,
                composed,
                quoteId: attemptId,
                stepOptions: {},
                inputsKey: null,
                feeLevel: 'normal',
                signingStartedAt,
                expiresAt: null,
                details: null,
            });
        });

        it('stamps the deadline from the validity window', () => {
            const solanaComposed = mockComposedStakingStep({ validityMs: 24_000 });
            const state = reduce(
                started,
                actions.stepComposed({ ...freeze, attemptId, composed: solanaComposed }),
                actions.stepSigning({ ...freeze, attemptId, feeLevel: 'high', signingStartedAt }),
            );

            expect(getStep(state, 'freeze')).toMatchObject({
                status: 'signing',
                feeLevel: 'high',
                expiresAt: signingStartedAt + 24_000,
            });
        });

        it('ignores a step that is not composed', () => {
            expect(
                reduce(
                    started,
                    actions.stepSigning({
                        ...freeze,
                        attemptId,
                        feeLevel: 'normal',
                        signingStartedAt,
                    }),
                ),
            ).toBe(started);
        });
    });

    describe('stepSigned', () => {
        it('keeps the composed data next to the signature', () => {
            expect(getStep(signedFreeze, 'freeze')).toEqual({
                ...stepBase,
                status: 'signed',
                attemptId,
                composed,
                quoteId: attemptId,
                stepOptions: {},
                inputsKey: null,
                feeLevel: 'normal',
                signingStartedAt,
                expiresAt: null,
                details: null,
                signed,
            });
        });

        it('ignores a step that is not signing', () => {
            expect(
                reduce(composedFreeze, actions.stepSigned({ ...freeze, attemptId, signed })),
            ).toBe(composedFreeze);
        });
    });

    describe('signing outcomes', () => {
        it.each([
            [
                'cancelled',
                'signing',
                signingFreeze,
                actions.stepCancelled({ ...freeze, attemptId }),
                null,
            ],
            [
                'cancelled',
                'signed',
                signedFreeze,
                actions.stepCancelled({ ...freeze, attemptId }),
                null,
            ],
            [
                'sign-failed',
                'signing',
                signingFreeze,
                actions.stepSignFailed({ ...freeze, attemptId, code: 'Failure_DataError' }),
                signFailed,
            ],
            [
                'expired',
                'signing',
                signingFreeze,
                actions.stepExpired({ ...freeze, attemptId }),
                expired,
            ],
            [
                'expired',
                'signed',
                signedFreeze,
                actions.stepExpired({ ...freeze, attemptId }),
                expired,
            ],
        ])('%s returns a %s step to composed', (_event, _status, state, action, error) => {
            expect(getStep(reduce(state, action), 'freeze')).toEqual({
                ...stepBase,
                status: 'composed',
                composeAttemptId: null,
                composed,
                quoteId: attemptId,
                stepOptions: {},
                inputsKey: null,
                error,
            });
        });

        it('refuses an outcome of another attempt or from the wrong status', () => {
            const otherAttempt = { ...freeze, attemptId: 'attempt-2' };

            expect(reduce(signingFreeze, actions.stepCancelled(otherAttempt))).toBe(signingFreeze);
            expect(
                reduce(broadcastingFreeze, actions.stepCancelled({ ...freeze, attemptId })),
            ).toBe(broadcastingFreeze);
            expect(
                reduce(signedFreeze, actions.stepSignFailed({ ...freeze, attemptId, code: null })),
            ).toBe(signedFreeze);
            expect(
                reduce(
                    signingFreeze,
                    actions.stepBroadcastFailed({ ...freeze, attemptId, code: null }),
                ),
            ).toBe(signingFreeze);
            expect(reduce(awaitingFreeze, actions.stepExpired({ ...freeze, attemptId }))).toBe(
                awaitingFreeze,
            );
        });

        it('returns a failed broadcast to signed with the same attempt and signature', () => {
            expect(
                getStep(
                    reduce(
                        broadcastingFreeze,
                        actions.stepBroadcastFailed({ ...freeze, attemptId, code: null }),
                    ),
                    'freeze',
                ),
            ).toEqual({ ...getStep(signedFreeze, 'freeze'), error: broadcastFailed });
        });
    });

    describe('stepBroadcasting', () => {
        it('moves a signed step to broadcasting', () => {
            expect(getStep(broadcastingFreeze, 'freeze')).toMatchObject({
                status: 'broadcasting',
                signed,
            });
        });

        it('ignores a step that is still signing', () => {
            expect(reduce(signingFreeze, actions.stepBroadcasting({ ...freeze, attemptId }))).toBe(
                signingFreeze,
            );
        });
    });

    describe('stepBroadcast', () => {
        it('awaits confirmation when the step asks for it', () => {
            expect(getStep(awaitingFreeze, 'freeze')).toEqual({
                ...stepBase,
                status: 'awaiting',
                txid: 'tx1',
                replacements: [],
            });
        });

        it('completes a step that does not await confirmation', () => {
            const state = reduce(
                broadcastingVote,
                actions.stepBroadcast({ ...vote, attemptId, txid: 'tx2' }),
            );

            expect(getStep(state, 'vote')).toEqual({
                ...voteBase,
                status: 'done',
                txid: 'tx2',
            });
        });

        it('ignores a step that is not broadcasting', () => {
            expect(
                reduce(signedFreeze, actions.stepBroadcast({ ...freeze, attemptId, txid: 'tx1' })),
            ).toBe(signedFreeze);
        });
    });

    describe('stepReplacementBroadcast', () => {
        const bump = actions.stepReplacementBroadcast({
            ...freeze,
            txid: 'tx1b',
            isCancellation: false,
        });

        it('keeps a replacement next to the original transaction', () => {
            const state = reduce(awaitingFreeze, bump);

            expect(getStep(state, 'freeze')).toMatchObject({
                status: 'awaiting',
                txid: 'tx1',
                replacements: [{ txid: 'tx1b', isCancellation: false }],
            });
            expect(reduce(state, bump)).toBe(state);
        });

        it('ignores a confirmed step', () => {
            expect(reduce(doneFreeze, bump)).toBe(doneFreeze);
        });
    });

    describe('stepConfirmed', () => {
        it('completes an awaiting step and keeps its txid', () => {
            expect(getStep(doneFreeze, 'freeze')).toEqual({
                ...stepBase,
                status: 'done',
                txid: 'tx1',
            });
            expect(getStep(doneFreeze, 'vote')).toBe(session.steps[1]);
        });

        it('ignores a step that is not awaiting', () => {
            expect(reduce(awaitingFreeze, actions.stepConfirmed({ ...vote, txid: 'tx2' }))).toBe(
                awaitingFreeze,
            );
        });
    });

    describe('stepFailed', () => {
        const confirmationFailed: StakingStepError = { kind: 'confirmation-failed', code: null };

        it('fails an awaiting step and keeps its txid', () => {
            const state = reduce(
                awaitingFreeze,
                actions.stepFailed({ ...freeze, txid: 'tx1', error: confirmationFailed }),
            );

            expect(getStep(state, 'freeze')).toEqual({
                ...stepBase,
                status: 'failed',
                txid: 'tx1',
                error: confirmationFailed,
            });
        });

        it('ignores a step that is not awaiting', () => {
            expect(
                reduce(
                    composedFreeze,
                    actions.stepFailed({ ...freeze, txid: 'tx1', error: confirmationFailed }),
                ),
            ).toBe(composedFreeze);
        });
    });

    describe('sessionDiscarded', () => {
        it.each([
            ['pending', started],
            ['composed', composedFreeze],
            ['signed', signedFreeze],
            ['awaiting', awaitingFreeze],
            ['done', doneFreeze],
        ])('removes a session whose current step is %s', (_status, state) => {
            expect(reduce(state, actions.sessionDiscarded({ sessionKey }))).toEqual({});
        });

        it.each([
            ['signing', signingFreeze],
            ['broadcasting', broadcastingFreeze],
        ])('refuses to remove a session with a %s step', (_status, state) => {
            expect(reduce(state, actions.sessionDiscarded({ sessionKey }))).toBe(state);
        });

        it('ignores an unknown session', () => {
            expect(
                reduce(started, actions.sessionDiscarded({ sessionKey: 'other' as never })),
            ).toBe(started);
        });
    });

    describe('removeAccount', () => {
        it('drops the sessions of the removed accounts only', () => {
            const removedAccount = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
            const otherSession = mockStakingSession({ plan, accountKey: removedAccount.key });
            const state = reduce(
                awaitingFreeze,
                actions.sessionStarted({ session: otherSession }),
                accountsActions.removeAccount([removedAccount]),
            );

            expect(Object.keys(state)).toEqual([sessionKey]);
        });
    });
});
