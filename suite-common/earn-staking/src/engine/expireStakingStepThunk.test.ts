import {
    mockComposedStakingStep,
    mockSignedStakingStep,
    mockStakingProductDescriptor,
} from '@suite-common/earn-staking-common/mocks';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import { type ExpireStakingStepThunkState, expireStakingStepThunk } from './expireStakingStepThunk';
import { mockStakingSession, mockStakingState } from '../../mocks';
import { type StakingState, stakingActions, stakingReducer } from '../state/stakingReducer';

const attemptId = 'attempt-1';
const VALIDITY_MS = 24_000;

const eth = mockStakingProductDescriptor();
const account = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const session = mockStakingSession({ accountKey: account.key });
const { key: sessionKey } = session;
const stake = { sessionKey, stepId: 'stake' };

type SignedStateParams = {
    validityMs: number | null;
    signingStartedAt: number;
};

const getSigningState = ({ validityMs, signingStartedAt }: SignedStateParams) =>
    [
        stakingActions.stepComposed({
            ...stake,
            attemptId,
            composed: mockComposedStakingStep({ validityMs }),
        }),
        stakingActions.stepSigning({ ...stake, attemptId, feeLevel: 'normal', signingStartedAt }),
    ].reduce(stakingReducer, mockStakingState({ descriptors: [eth], sessions: [session] }));

const getSignedState = (params: SignedStateParams) =>
    stakingReducer(
        getSigningState(params),
        stakingActions.stepSigned({ ...stake, attemptId, signed: mockSignedStakingStep() }),
    );

const isStakingAction = (action: unknown) =>
    Object.values(stakingActions).some(creator => creator.match(action));

const signedAttempt = { sessionId: session.id, stepId: 'stake', attemptId };

const run = async (staking: StakingState, attempt = signedAttempt) => {
    const state: ExpireStakingStepThunkState = {
        earn: { staking },
        wallet: { accounts: [account] },
    };
    const getState = () => state;
    const { actions, dispatch } = createMockDispatch({ getState });
    const result = await expireStakingStepThunk({ sessionKey, attempt })(dispatch, getState, {});

    return { actions: actions.filter(isStakingAction), result };
};

describe('expireStakingStepThunk', () => {
    it('returns a signed step past its deadline to composed, as expired', async () => {
        const expired = getSignedState({ validityMs: VALIDITY_MS, signingStartedAt: 1 });
        const { actions, result } = await run(expired);

        expect(expireStakingStepThunk.fulfilled.match(result)).toBe(true);
        expect(actions).toEqual([stakingActions.stepExpired({ ...stake, attemptId })]);
    });

    it('keeps a signature that is still valid', async () => {
        const valid = getSignedState({ validityMs: VALIDITY_MS, signingStartedAt: Date.now() });
        const { actions, result } = await run(valid);

        expect(result.payload).toBe('step-not-ready');
        expect(actions).toEqual([]);
    });

    it('keeps a signature that has no deadline', async () => {
        const { actions, result } = await run(
            getSignedState({ validityMs: null, signingStartedAt: 1 }),
        );

        expect(result.payload).toBe('step-not-ready');
        expect(actions).toEqual([]);
    });

    it('leaves a step that is still signing to its signing', async () => {
        const { actions, result } = await run(
            getSigningState({ validityMs: VALIDITY_MS, signingStartedAt: 1 }),
        );

        expect(result.payload).toBe('step-not-ready');
        expect(actions).toEqual([]);
    });

    it.each([
        { name: 'another session', attempt: { ...signedAttempt, sessionId: 'session-other' } },
        { name: 'an older signing', attempt: { ...signedAttempt, attemptId: 'attempt-0' } },
    ])('leaves the signature alone when asked to expire $name', async ({ attempt }) => {
        const expired = getSignedState({ validityMs: VALIDITY_MS, signingStartedAt: 1 });
        const { actions, result } = await run(expired, attempt);

        expect(result.payload).toBe('attempt-superseded');
        expect(actions).toEqual([]);
    });
});
