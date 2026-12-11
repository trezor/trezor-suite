import { type Middleware, type UnknownAction, combineReducers, isAction } from '@reduxjs/toolkit';

import {
    StakingAdapterError,
    type StakingPlan,
    type StakingProductAdapter,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockStakingPlan,
    mockStakingPosition,
    mockStakingProductAdapter,
    mockStakingProductDescriptor,
    mockStakingStep,
} from '@suite-common/earn-staking-common/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { accountsActions } from '@suite-common/wallet-core';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { STAKING_ENGINE_ACTION_PREFIX } from './constants';
import {
    type PlanStakingOperationThunkDeps,
    type PlanStakingOperationThunkState,
    planStakingOperationThunk,
} from './planStakingOperationThunk';
import {
    mockStakingProductRepository,
    mockStakingQueryClient,
    mockStakingServices,
    mockStakingSession,
    mockStakingState,
} from '../../mocks';
import { type StakingState, stakingActions, stakingReducer } from '../state/stakingReducer';
import { getStakingSessionKey } from '../state/stakingSessionKey';
import { selectStakingSession } from '../state/stakingSessionSelectors';
import type { StakingSessionStep } from '../state/stakingSessionStep';

const attemptId = 'attempt-1';
const eth = mockStakingProductDescriptor();
const account = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const plan = mockStakingPlan({
    options: { instant: true },
    steps: [
        mockStakingStep({ id: 'stake-1', awaitConfirmation: true }),
        mockStakingStep({ id: 'stake-2' }),
    ],
});
const sessionKey = getStakingSessionKey({
    accountKey: account.key,
    productId: eth.id,
    operation: 'stake',
});
const params: Parameters<typeof planStakingOperationThunk>[0] = {
    accountKey: account.key,
    productId: eth.id,
    operation: 'stake',
    amount: plan.amount,
    options: { instant: true },
};

type InitStoreParams = {
    planOperation?: StakingProductAdapter['planOperation'];
    staking?: StakingState;
};

const initStore = ({
    planOperation = mock(() => Promise.resolve(plan)),
    staking = mockStakingState({ descriptors: [eth] }),
}: InitStoreParams = {}) => {
    const adapter = mockStakingProductAdapter({ descriptor: eth, planOperation });
    const actions: UnknownAction[] = [];
    const recorder: Middleware = () => next => action => {
        if (isAction(action) && !action.type.startsWith(STAKING_ENGINE_ACTION_PREFIX)) {
            actions.push(action);
        }

        return next(action);
    };
    const root = createTestCompositionRoot<
        PlanStakingOperationThunkDeps,
        PlanStakingOperationThunkState
    >({
        services: () => ({
            queryClient: mockStakingQueryClient(),
            staking: mockStakingServices({
                stakingProductRepository: mockStakingProductRepository({
                    get: mock(() => adapter),
                }),
            }),
        }),
        middleware: [recorder],
        reducer: {
            earn: combineReducers({ staking: stakingReducer }),
            wallet: combineReducers({
                accounts: (state = [account], action: UnknownAction) =>
                    accountsActions.removeAccount.match(action) ? [] : state,
            }),
        },
        preloadedState: { earn: { staking } },
    });

    return { store: root.services.store, adapter, actions };
};

type Store = ReturnType<typeof initStore>['store'];

const planStake = (store: Store, overrides: Partial<typeof params> = {}) =>
    store.dispatch(planStakingOperationThunk({ ...params, ...overrides }));

const pendingStep = (step: (typeof plan.steps)[number]): StakingSessionStep => ({
    id: step.id,
    kind: step.kind,
    awaitConfirmation: step.awaitConfirmation,
    review: step.review,
    error: null,
    status: 'pending',
    composeAttemptId: null,
    stepOptions: null,
});

describe('planStakingOperationThunk', () => {
    beforeEach(() => {
        jest.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
        jest.useRealTimers();
    });

    it('plans the operation and starts a session with every step pending', async () => {
        const { store, adapter, actions } = initStore();
        const result = await planStake(store);

        expect(planStakingOperationThunk.fulfilled.match(result)).toBe(true);
        expect(result.payload).toBe(sessionKey);
        expect(adapter.planOperation).toHaveBeenCalledWith({
            account,
            position: null,
            operation: 'stake',
            options: { instant: true },
            amount: plan.amount,
            productInfo: null,
        });
        expect(actions).toEqual([
            stakingActions.sessionStarted({
                session: {
                    id: expect.any(String),
                    key: sessionKey,
                    accountKey: account.key,
                    plan,
                    planKey: null,
                    steps: plan.steps.map(pendingStep),
                    createdAt: expect.any(Number),
                },
            }),
        ]);
        expect(selectStakingSession(store.getState(), sessionKey)?.plan).toEqual(plan);
        expect(result.meta).toMatchObject({
            sessionId: selectStakingSession(store.getState(), sessionKey)?.id,
        });
    });

    it('keeps the key the caller planned with on the session', async () => {
        const { store } = initStore();

        await planStake(store, { planKey: 'stake|1-eth' });

        expect(selectStakingSession(store.getState(), sessionKey)?.planKey).toBe('stake|1-eth');
    });

    it('starts no session when the plan was aborted while the adapter planned', async () => {
        let resolvePlan: (planned: StakingPlan) => void = () => {};
        const { store, actions } = initStore({
            planOperation: mock(
                () =>
                    new Promise<StakingPlan>(resolve => {
                        resolvePlan = resolve;
                    }),
            ),
        });

        const planned = planStake(store);

        planned.abort();
        resolvePlan(plan);
        await planned;
        // The payload creator keeps running after the abort; let it finish before asserting.
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(actions).toEqual([]);
        expect(selectStakingSession(store.getState(), sessionKey)).toBeNull();
    });

    it('refuses a product of another network before the adapter plans', async () => {
        const thod = mockStakingProductDescriptor({ networkSymbol: asNetworkSymbol('thod') });
        const { store, adapter, actions } = initStore({
            staking: mockStakingState({ descriptors: [eth, thod] }),
        });

        const result = await planStake(store, { productId: thod.id });

        expect(result.payload).toBe('product-network-mismatch');
        expect(adapter.planOperation).not.toHaveBeenCalled();
        expect(actions).toEqual([]);
    });

    it('starts no session when the account was removed while the adapter planned', async () => {
        let store: Store | null = null;
        const started = initStore({
            planOperation: mock(() => {
                store?.dispatch(accountsActions.removeAccount([account]));

                return Promise.resolve(plan);
            }),
        });

        store = started.store;

        const result = await planStake(store);

        expect(result.payload).toBe('account-not-found');
        expect(selectStakingSession(store.getState(), sessionKey)).toBeNull();
    });

    it('replaces an idle session with the same key', async () => {
        const idle = mockStakingSession({ plan, accountKey: account.key, createdAt: 1 });
        const { store, actions } = initStore({
            staking: mockStakingState({ descriptors: [eth], sessions: [idle] }),
        });
        const result = await planStake(store);

        expect(result.payload).toBe(sessionKey);
        expect(actions).toHaveLength(1);
        expect(selectStakingSession(store.getState(), sessionKey)?.id).not.toBe(idle.id);
    });

    it('rejects an unknown account', async () => {
        const { store, adapter, actions } = initStore();
        const result = await planStake(store, {
            accountKey: mockWalletAccount({ symbol: asNetworkSymbol('sol') }).key,
        });

        expect(result.payload).toBe('account-not-found');
        expect(adapter.planOperation).not.toHaveBeenCalled();
        expect(actions).toEqual([]);
    });

    it('rejects a product that is not registered', async () => {
        const sol = mockStakingProductDescriptor({
            networkSymbol: asNetworkSymbol('sol'),
            type: 'native',
        });
        const { store } = initStore();
        const result = await planStake(store, { productId: sol.id });

        expect(result.payload).toBe('product-not-found');
    });

    it('stores the unstake plan under the requested account and product', async () => {
        const position = mockStakingPosition();
        const amount = position.balances.staked;
        const unstakePlan = mockStakingPlan({
            operation: 'unstake',
            amount,
            steps: [mockStakingStep({ id: 'unstake', kind: 'unstake' })],
        });
        const { store, adapter } = initStore({
            planOperation: mock(() => Promise.resolve(unstakePlan)),
            staking: mockStakingState({
                descriptors: [eth],
                positions: { [account.key]: [position] },
            }),
        });
        const key = getStakingSessionKey({
            accountKey: account.key,
            productId: eth.id,
            operation: 'unstake',
        });
        const result = await planStake(store, { operation: 'unstake', amount, options: {} });

        expect(result.payload).toBe(key);
        expect(adapter.planOperation).toHaveBeenCalledWith(
            expect.objectContaining({ operation: 'unstake', amount, position }),
        );
        expect(selectStakingSession(store.getState(), key)).toMatchObject({
            plan: { productId: eth.id, operation: 'unstake', amount },
            steps: [{ kind: 'unstake', status: 'pending' }],
        });
    });

    it.each([
        {
            name: 'the product does not offer',
            operation: 'claim' as const,
            positions: { [account.key]: [mockStakingPosition({ operations: ['stake', 'claim'] })] },
        },
        {
            name: 'the stored position does not offer',
            operation: 'withdraw' as const,
            positions: { [account.key]: [mockStakingPosition()] },
        },
        { name: 'needs a position the account does not have', operation: 'unstake' as const },
    ])('rejects an operation $name', async ({ operation, positions }) => {
        const { store, adapter, actions } = initStore({
            staking: mockStakingState({ descriptors: [eth], positions }),
        });
        const result = await planStake(store, { operation });

        expect(result.payload).toBe('operation-not-available');
        expect(adapter.planOperation).not.toHaveBeenCalled();
        expect(actions).toEqual([]);
    });

    it('rejects while a session with the same key has an active step', async () => {
        const firstStep = { sessionKey, stepId: 'stake-1', attemptId };
        const { store, adapter, actions } = initStore({
            staking: [
                stakingActions.stepComposed({ ...firstStep, composed: mockComposedStakingStep() }),
                stakingActions.stepSigning({
                    ...firstStep,
                    feeLevel: 'normal',
                    signingStartedAt: 1,
                }),
            ].reduce(
                stakingReducer,
                mockStakingState({
                    descriptors: [eth],
                    sessions: [mockStakingSession({ plan, accountKey: account.key })],
                }),
            ),
        });
        const result = await planStake(store);

        expect(result.payload).toBe('session-active');
        expect(adapter.planOperation).not.toHaveBeenCalled();
        expect(actions).toEqual([]);
    });

    it('drops a plan result when a newer plan started meanwhile', async () => {
        jest.useFakeTimers();

        let store: Store | null = null;
        const newerPlan = mockStakingPlan({
            ...plan,
            amount: stakingAmountSchema.parse('2000000000000000000'),
        });
        let calls = 0;
        const started = initStore({
            planOperation: mock(async () => {
                calls += 1;

                if (calls > 1) return newerPlan;

                jest.setSystemTime(Date.now() + 1);
                await store
                    ?.dispatch(planStakingOperationThunk({ ...params, amount: newerPlan.amount }))
                    .unwrap();

                return plan;
            }),
        });

        store = started.store;

        const result = await planStake(store);

        expect(result.payload).toBe('attempt-superseded');
        expect(selectStakingSession(store.getState(), sessionKey)?.plan).toEqual(newerPlan);
        expect(started.actions).toHaveLength(2);
    });

    it('rejects when the adapter cannot plan and starts no session', async () => {
        const { store, actions } = initStore({
            planOperation: mock(() =>
                Promise.reject(new StakingAdapterError('amount-below-minimum')),
            ),
        });
        const result = await planStake(store);

        expect(result.payload).toBe('adapter-failed');
        expect(result.meta).toMatchObject({ code: 'amount-below-minimum' });
        expect(actions).toEqual([]);
        expect(console.warn).toHaveBeenCalledWith(
            'Staking stake plan failed: amount-below-minimum',
        );
    });

    it('throws on an invalid plan outside production', async () => {
        const invalidPlan = { ...plan, steps: [] } as StakingPlan;
        const { store, actions } = initStore({
            planOperation: mock(() => Promise.resolve(invalidPlan)),
        });
        const result = await planStake(store);

        expect(planStakingOperationThunk.rejected.match(result)).toBe(true);
        expect(result.payload).toBeUndefined();
        expect(actions).toEqual([]);
    });
});
