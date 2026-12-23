/**
 * @jest-environment jsdom
 */
import { combineReducers } from '@reduxjs/toolkit';

import {
    type StakingRootState,
    selectStakingReview,
    stakingActions,
    stakingReducer,
} from '@suite-common/earn-staking';
import {
    mockStakingSession,
    mockStakingSigningStep,
    mockStakingState,
} from '@suite-common/earn-staking/mocks';
import {
    act,
    createTestCompositionRoot,
    renderHookWithStoreProvider,
} from '@suite-common/test-utils';
import { type AccountsRootState } from '@suite-common/wallet-core';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { useStakingTxReview } from './useStakingTxReview';

const SIGNING_STARTED_AT = 1_777_000_000_000;

const account = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const signingStep = mockStakingSigningStep({ signingStartedAt: SIGNING_STARTED_AT });
const session = mockStakingSession({ accountKey: account.key, steps: [signingStep] });
const attempt = {
    sessionKey: session.key,
    stepId: signingStep.id,
    attemptId: signingStep.attemptId,
};

type HookState = StakingRootState & AccountsRootState;

const renderReview = (sessions = [session]) => {
    const { services } = createTestCompositionRoot<void, HookState>({
        services: () => ({}),
        reducer: {
            earn: combineReducers({ staking: stakingReducer }),
            wallet: combineReducers({ accounts: (state = [account]) => state }),
        },
        preloadedState: { earn: { staking: mockStakingState({ sessions }) } },
    });

    const rendered = renderHookWithStoreProvider(() => useStakingTxReview(), { services });

    return { ...rendered, store: services.store };
};

describe('useStakingTxReview', () => {
    it('reviews the step that is signing, for the account of its session', () => {
        const { result } = renderReview();

        expect(result.current.stakingTxReview).toMatchObject({
            accountKey: account.key,
            precomposedTx: { createdTimestamp: SIGNING_STARTED_AT },
        });
        expect(result.current.stakingAccount).toBe(account);
        expect(result.current.stakingReview?.step.attemptId).toBe(signingStep.attemptId);
    });

    it('reviews nothing while no step is signed', () => {
        const { result } = renderReview([]);

        expect(result.current).toEqual({
            stakingReview: null,
            stakingAccount: null,
            stakingTxReview: null,
        });
    });

    it('keeps the review of a signature that expired, which the session no longer has', () => {
        const { result, store } = renderReview();

        act(() => {
            store.dispatch(stakingActions.stepExpired(attempt));
        });

        expect(selectStakingReview(store.getState())).toBeNull();
        expect(result.current.stakingTxReview?.precomposedTx.createdTimestamp).toBe(
            SIGNING_STARTED_AT,
        );
        expect(result.current.stakingReview?.step.attemptId).toBe(signingStep.attemptId);
    });

    it('marks the review it keeps as one with no signature left to send', () => {
        const { result, store } = renderReview();

        expect(result.current.stakingTxReview?.isSignatureHeld).toBeUndefined();

        act(() => {
            store.dispatch(stakingActions.stepExpired(attempt));
        });

        expect(result.current.stakingTxReview?.isSignatureHeld).toBe(true);
    });

    it('follows the signing that replaced the expired one', () => {
        const { result, store } = renderReview();

        act(() => {
            store.dispatch(stakingActions.stepExpired(attempt));
            store.dispatch(
                stakingActions.stepSigning({
                    ...attempt,
                    attemptId: 'attempt-2',
                    feeLevel: 'high',
                    signingStartedAt: SIGNING_STARTED_AT + 30_000,
                }),
            );
        });

        expect(result.current.stakingReview?.step.attemptId).toBe('attempt-2');
        expect(result.current.stakingTxReview).toMatchObject({
            precomposedTx: { createdTimestamp: SIGNING_STARTED_AT + 30_000 },
            precomposedForm: { selectedFee: 'high' },
        });
    });
});
