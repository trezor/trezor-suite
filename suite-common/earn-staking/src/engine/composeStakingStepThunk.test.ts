import {
    type Dispatch,
    type Middleware,
    type UnknownAction,
    combineReducers,
    createAction,
    isAction,
} from '@reduxjs/toolkit';

import { type AnalyticsSharedEvents } from '@suite-common/analytics';
import { deviceInitialState } from '@suite-common/device';
import {
    type ComposedStakingStep,
    StakingAdapterError,
    type StakingProductAdapter,
} from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockSignedStakingStep,
    mockStakingPlan,
    mockStakingProductAdapter,
    mockStakingProductDescriptor,
    mockStakingProductInfo,
    mockStakingStep,
    mockStakingVoteAllocation,
} from '@suite-common/earn-staking-common/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    blockchainInitialState,
    feesInitialState,
    fetchAndUpdateAccountThunk,
    initialWalletSettingsState,
    stellarContractTokensInitialState,
    transactionsInitialState,
    updateFeeInfoThunk,
} from '@suite-common/wallet-core';
import type { Account, FeeInfo, FeesState } from '@suite-common/wallet-types';
import { mockGetTradedAccountKeys, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import { mock } from '@trezor/dependency-injection';
import type { WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type ComposeStakingStepThunkDeps,
    type ComposeStakingStepThunkState,
    composeStakingStepThunk,
} from './composeStakingStepThunk';
import { STAKING_ENGINE_ACTION_PREFIX } from './constants';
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

// The raw fee info of the network in wei, as the fees reducer holds it.
const rawFeeInfo: FeeInfo = {
    blockHeight: 21_000_000,
    blockTime: 12,
    minFee: 1,
    maxFee: 100,
    minPriorityFee: 1,
    levels: [
        {
            label: 'normal',
            feePerUnit: '2100000000',
            feeLimit: '21000',
            maxFeePerGas: '2100000000',
            maxPriorityFeePerGas: '1000000000',
            blocks: 3,
        },
    ],
};
// The rates the app starts with, before the backend reported the network's own.
const preloadedFeeInfo: FeeInfo = {
    ...rawFeeInfo,
    levels: [{ label: 'normal', feePerUnit: '1000000000', feeLimit: '21000', blocks: 3 }],
};
// What the backend reports when the rates are fetched; undefined when the fetch fails.
let fetchedFeeInfo: FeeInfo | undefined = rawFeeInfo;
// What happens in the store while the fee info is fetched.
let onFeeInfoFetch: (dispatch: Dispatch) => void = () => {};
const feeInfoFetched = createAction<FeeInfo>('test/feeInfoFetched');

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    fetchAndUpdateAccountThunk: jest.fn(() => () => Promise.resolve()),
    updateFeeInfoThunk: jest.fn(() => (dispatch: Dispatch) => {
        onFeeInfoFetch(dispatch);

        if (fetchedFeeInfo !== undefined) {
            dispatch(feeInfoFetched(fetchedFeeInfo));
        }

        return Promise.resolve();
    }),
}));

const attemptId = 'attempt-1';
const accountsChanged = createAction<Account[]>('test/accountsChanged');
const eth = mockStakingProductDescriptor();
const account = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const plan = mockStakingPlan({
    steps: [
        mockStakingStep({ id: 'freeze', kind: 'freeze', awaitConfirmation: true }),
        mockStakingStep({ id: 'vote', kind: 'vote' }),
    ],
});
const session = mockStakingSession({ plan, accountKey: account.key });
const sessionKey = session.key;
const freeze = { sessionKey, stepId: 'freeze' };
const composed = mockComposedStakingStep();
const anyAttempt = { ...freeze, attemptId: expect.any(String) as string };
const productInfo = mockStakingProductInfo();
const transaction: WalletAccountTransaction = {
    type: 'sent',
    txid: 'tx-pending',
    amount: '1000000000000000000',
    fee: '462000000000000',
    blockHeight: undefined,
    targets: [],
    tokens: [],
    internalTransfers: [],
    details: { vin: [], vout: [], size: 0, totalInput: '0', totalOutput: '0' },
    descriptor: account.descriptor,
    deviceState: account.deviceState,
    symbol: account.symbol,
};
const convertedFeeInfo = {
    levels: [
        { label: 'normal', feePerUnit: '2.1', maxFeePerGas: '2.1', maxPriorityFeePerGas: '1' },
    ],
};

type InitStoreParams = {
    composeStep?: StakingProductAdapter['composeStep'];
    staking?: StakingState;
    fees?: FeesState;
};

const initStore = ({
    composeStep = mock(() => Promise.resolve(composed)),
    staking = mockStakingState({ descriptors: [eth], sessions: [session] }),
    fees = feesInitialState,
}: InitStoreParams = {}) => {
    const adapter = mockStakingProductAdapter({ descriptor: eth, composeStep });
    const transactions = {
        ...transactionsInitialState,
        transactions: { [account.key]: [transaction] },
    };
    const actions: UnknownAction[] = [];
    const recorder: Middleware = () => next => action => {
        // The engine thunks' lifecycle actions and the test's fakes stay out of the record.
        if (
            isAction(action) &&
            !action.type.startsWith(STAKING_ENGINE_ACTION_PREFIX) &&
            !action.type.startsWith('test/')
        ) {
            actions.push(action);
        }

        return next(action);
    };
    const root = createTestCompositionRoot<
        ComposeStakingStepThunkDeps,
        ComposeStakingStepThunkState
    >({
        services: () => ({
            staking: mockStakingServices({
                stakingProductRepository: mockStakingProductRepository({
                    get: mock(() => adapter),
                }),
            }),
            analytics: mockAnalytics<AnalyticsSharedEvents>(),
            getTradedAccountKeys: mockGetTradedAccountKeys(),
            queryClient: mockStakingQueryClient({ productInfo: { [eth.id]: productInfo } }),
        }),
        middleware: [recorder],
        reducer: {
            earn: combineReducers({ staking: stakingReducer }),
            wallet: combineReducers({
                accounts: (state = [account], action: UnknownAction) =>
                    accountsChanged.match(action) ? action.payload : state,
                blockchain: (state = blockchainInitialState) => state,
                transactions: (state = transactions) => state,
                fees: (state = fees, action: UnknownAction) =>
                    feeInfoFetched.match(action)
                        ? { ...state, [account.symbol]: { status: 'loaded', data: action.payload } }
                        : state,
                settings: (state = initialWalletSettingsState) => state,
                stellarContractTokens: (state = stellarContractTokensInitialState) => state,
            }),
            device: (state = deviceInitialState) => state,
            notifications: (state = []) => state,
            tokenDefinitions: (state = {}) => state,
        },
        preloadedState: { earn: { staking } },
    });

    return { store: root.services.store, adapter, actions };
};

type Store = ReturnType<typeof initStore>['store'];

const getStep = (store: Store, key = sessionKey) =>
    selectStakingSession(store.getState(), key)?.steps[0];

const compose = (
    store: Store,
    params: Parameters<typeof composeStakingStepThunk>[0] = { sessionKey },
) => store.dispatch(composeStakingStepThunk(params));

const composedState = (step: ComposedStakingStep = composed) =>
    stakingReducer(
        mockStakingState({ descriptors: [eth], sessions: [session] }),
        stakingActions.stepComposed({ ...freeze, attemptId, composed: step }),
    );

describe('composeStakingStepThunk', () => {
    beforeEach(() => {
        jest.spyOn(console, 'warn').mockImplementation(() => {});
        jest.mocked(updateFeeInfoThunk).mockClear();
        jest.mocked(fetchAndUpdateAccountThunk).mockClear();
        fetchedFeeInfo = rawFeeInfo;
        onFeeInfoFetch = () => {};
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('composes the current step through the adapter', async () => {
        const { store, adapter, actions } = initStore();
        const result = await compose(store);

        expect(composeStakingStepThunk.fulfilled.match(result)).toBe(true);
        expect(result.payload).toEqual(composed);
        expect(adapter.composeStep).toHaveBeenCalledWith({
            account,
            plan,
            step: plan.steps[0],
            transactions: [transaction],
            productInfo,
            customFee: null,
            feeInfo: convertedFeeInfo,
            stepOptions: {},
        });
        expect(actions).toEqual([
            stakingActions.stepComposing(anyAttempt),
            stakingActions.stepComposed({ ...anyAttempt, composed, stepOptions: {} }),
        ]);
        expect(getStep(store)).toMatchObject({
            status: 'composed',
            composed,
            stepOptions: {},
            composeAttemptId: expect.any(String),
        });
    });

    it('fetches the rates of the account network when the reducer has none', async () => {
        const { store } = initStore();

        await compose(store);

        expect(updateFeeInfoThunk).toHaveBeenCalledWith({ networkSymbol: 'eth' });
    });

    it('fetches the live rates over the preloaded ones', async () => {
        const { store, adapter } = initStore({
            fees: { [account.symbol]: { status: 'preloaded', data: preloadedFeeInfo } },
        });

        await compose(store);

        expect(updateFeeInfoThunk).toHaveBeenCalledWith({ networkSymbol: 'eth' });
        expect(adapter.composeStep).toHaveBeenCalledWith(
            expect.objectContaining({ feeInfo: convertedFeeInfo }),
        );
    });

    it('composes on loaded rates without fetching them again', async () => {
        fetchedFeeInfo = undefined;
        const { store, adapter } = initStore({
            fees: { [account.symbol]: { status: 'loaded', data: rawFeeInfo } },
        });

        await compose(store);

        expect(updateFeeInfoThunk).not.toHaveBeenCalled();
        expect(adapter.composeStep).toHaveBeenCalledWith(
            expect.objectContaining({ feeInfo: convertedFeeInfo }),
        );
    });

    it.each(['error', 'loading'] as const)(
        'composes on the rates it has, without fetching again, while the fee status is %s',
        async status => {
            const { store, adapter } = initStore({
                fees: { [account.symbol]: { status, data: rawFeeInfo } },
            });

            await compose(store);

            expect(updateFeeInfoThunk).not.toHaveBeenCalled();
            expect(adapter.composeStep).toHaveBeenCalledWith(
                expect.objectContaining({ feeInfo: convertedFeeInfo }),
            );
        },
    );

    it('keeps the preloaded rates when the fetch fails', async () => {
        fetchedFeeInfo = undefined;
        const { store, adapter } = initStore({
            fees: { [account.symbol]: { status: 'preloaded', data: preloadedFeeInfo } },
        });

        await compose(store);

        expect(adapter.composeStep).toHaveBeenCalledWith(
            expect.objectContaining({
                feeInfo: expect.objectContaining({
                    levels: [{ label: 'normal', feePerUnit: '1' }],
                }),
            }),
        );
    });

    it('composes on the account as it stands once the fee info arrives', async () => {
        const syncedAccount = mockWalletAccount({
            symbol: asNetworkSymbol('eth'),
            balance: '2000000000000000000',
        });

        onFeeInfoFetch = dispatch => {
            dispatch(accountsChanged([syncedAccount]));
        };

        const { store, adapter } = initStore();

        await compose(store);

        expect(adapter.composeStep).toHaveBeenCalledWith(
            expect.objectContaining({ account: syncedAccount }),
        );
    });

    it('composes without network levels when the fee info is missing', async () => {
        fetchedFeeInfo = undefined;
        const { store, adapter } = initStore();

        await compose(store);

        expect(adapter.composeStep).toHaveBeenCalledWith(
            expect.objectContaining({ feeInfo: { levels: [] } }),
        );
    });

    it('passes the step options to the adapter and keeps them on the step', async () => {
        const { store, adapter } = initStore();
        const stepOptions = { votes: mockStakingVoteAllocation({ TLuganodes: '3000000' }) };

        await compose(store, { sessionKey, stepOptions });

        expect(adapter.composeStep).toHaveBeenCalledWith(expect.objectContaining({ stepOptions }));
        expect(getStep(store)).toMatchObject({ status: 'composed', stepOptions });
    });

    it('keeps the inputs key it was given on the composed step', async () => {
        const { store } = initStore();

        await compose(store, { sessionKey, inputsKey: 'fee-25' });

        expect(getStep(store)).toMatchObject({ status: 'composed', inputsKey: 'fee-25' });
    });

    it('rejects invalid step options before the adapter sees them', async () => {
        const { store, adapter, actions } = initStore();
        const result = await compose(store, {
            sessionKey,
            stepOptions: { votes: { TLuganodes: 3 } as never },
        });

        expect(result.payload).toBe('invalid-step-options');
        expect(adapter.composeStep).not.toHaveBeenCalled();
        expect(actions).toEqual([]);
    });

    it('passes a custom fee to the adapter', async () => {
        const { store, adapter } = initStore();
        const customFee = { feePerUnit: '25', feeLimit: '220000' };

        await compose(store, { sessionKey, customFee });

        expect(adapter.composeStep).toHaveBeenCalledWith(expect.objectContaining({ customFee }));
    });

    it('rejects an invalid custom fee before the adapter sees it', async () => {
        const { store, adapter, actions } = initStore();
        const result = await compose(store, {
            sessionKey,
            customFee: { feePerUnit: '25', maxFeePerGas: '30' },
        });

        expect(result.payload).toBe('invalid-custom-fee');
        expect(adapter.composeStep).not.toHaveBeenCalled();
        expect(actions).toEqual([]);
    });

    it('recomposes a step that is already composed', async () => {
        const recomposed = mockComposedStakingStep({ validityMs: 24_000 });
        const { store, actions } = initStore({
            composeStep: mock(() => Promise.resolve(recomposed)),
            staking: composedState(),
        });
        const result = await compose(store);

        expect(result.payload).toEqual(recomposed);
        expect(actions).toEqual([
            stakingActions.stepComposing(anyAttempt),
            stakingActions.stepComposed({ ...anyAttempt, composed: recomposed, stepOptions: {} }),
        ]);
    });

    it('drops what an aborted attempt composes and stops the step waiting for it', async () => {
        let release: (step: ComposedStakingStep) => void = () => {};
        const { store, actions } = initStore({
            composeStep: mock(
                () =>
                    new Promise<ComposedStakingStep>(resolve => {
                        release = resolve;
                    }),
            ),
            staking: composedState(),
        });
        const request = compose(store);

        await Promise.resolve();
        request.abort();
        release(mockComposedStakingStep({ validityMs: 24_000 }));
        await request;
        await new Promise(process.nextTick);

        expect(actions).toEqual([
            stakingActions.stepComposing(anyAttempt),
            stakingActions.stepComposeAbandoned(anyAttempt),
        ]);
        expect(getStep(store)).toMatchObject({
            status: 'composed',
            composed,
            composeAttemptId: attemptId,
        });
    });

    it('rejects an unknown session', async () => {
        const { store, adapter, actions } = initStore();
        const result = await compose(store, {
            sessionKey: getStakingSessionKey({
                accountKey: account.key,
                productId: eth.id,
                operation: 'claim',
            }),
        });

        expect(result.payload).toBe('session-not-found');
        expect(adapter.composeStep).not.toHaveBeenCalled();
        expect(actions).toEqual([]);
    });

    it('rejects a step that is past composing', async () => {
        const { store, adapter, actions } = initStore({
            staking: stakingReducer(
                composedState(),
                stakingActions.stepSigning({
                    ...freeze,
                    attemptId,
                    feeLevel: 'normal',
                    signingStartedAt: 1,
                }),
            ),
        });
        const result = await compose(store);

        expect(result.payload).toBe('step-not-ready');
        expect(adapter.composeStep).not.toHaveBeenCalled();
        expect(actions).toEqual([]);
    });

    it('rejects a complete session', async () => {
        const stakeSession = mockStakingSession({ accountKey: account.key });
        const stake = { sessionKey: stakeSession.key, stepId: 'stake', attemptId };
        const { store } = initStore({
            staking: [
                stakingActions.stepComposed({ ...stake, composed }),
                stakingActions.stepSigning({ ...stake, feeLevel: 'normal', signingStartedAt: 1 }),
                stakingActions.stepSigned({ ...stake, signed: mockSignedStakingStep() }),
                stakingActions.stepBroadcasting(stake),
                stakingActions.stepBroadcast({ ...stake, txid: 'tx1' }),
            ].reduce(
                stakingReducer,
                mockStakingState({ descriptors: [eth], sessions: [stakeSession] }),
            ),
        });
        const result = await compose(store, { sessionKey: stakeSession.key });

        expect(result.payload).toBe('step-not-ready');
    });

    it('records an adapter failure on the step with its code', async () => {
        const { store, actions } = initStore({
            composeStep: mock(() => Promise.reject(new StakingAdapterError('gas-estimate-failed'))),
        });
        const result = await compose(store);

        expect(result.payload).toBe('adapter-failed');
        expect(actions).toEqual([
            stakingActions.stepComposing(anyAttempt),
            stakingActions.stepComposeFailed({
                ...anyAttempt,
                error: { kind: 'compose-failed', code: 'gas-estimate-failed' },
            }),
        ]);
        expect(getStep(store)).toMatchObject({
            status: 'pending',
            error: { kind: 'compose-failed', code: 'gas-estimate-failed' },
        });
        expect(console.warn).toHaveBeenCalledWith(
            'Staking step freeze compose failed: gas-estimate-failed',
        );
    });

    it('records any other failure without a code', async () => {
        const { store, actions } = initStore({
            composeStep: mock(() => Promise.reject(new Error('network down'))),
        });

        await compose(store);

        expect(actions).toEqual([
            stakingActions.stepComposing(anyAttempt),
            stakingActions.stepComposeFailed({
                ...anyAttempt,
                error: { kind: 'compose-failed', code: null },
            }),
        ]);
    });

    it('refreshes the account when the chain refused the step on a state it has not synced', async () => {
        const staleComposed = mockComposedStakingStep({
            feeLevels: {
                normal: {
                    type: 'error',
                    error: 'INSUFFICIENT_ACTIVE_STAKE',
                    errorMessage: null,
                    isAccountStale: true,
                },
            },
            unsignedTx: null,
            validityMs: null,
        });
        const { store } = initStore({ composeStep: mock(() => Promise.resolve(staleComposed)) });

        await compose(store);

        expect(getStep(store)).toMatchObject({ status: 'composed', composed: staleComposed });
        expect(fetchAndUpdateAccountThunk).toHaveBeenCalledWith({
            accountKey: account.key,
            forceFullRefresh: true,
        });
    });

    it('refreshes the account and marks the step stale when the adapter refuses on a stale state', async () => {
        const { store } = initStore({
            composeStep: mock(() =>
                Promise.reject(
                    new StakingAdapterError('nothing-to-claim', { isAccountStale: true }),
                ),
            ),
        });

        await compose(store);

        expect(getStep(store)).toMatchObject({
            status: 'pending',
            error: { kind: 'compose-failed', code: 'nothing-to-claim', isAccountStale: true },
        });
        expect(fetchAndUpdateAccountThunk).toHaveBeenCalledWith({
            accountKey: account.key,
            forceFullRefresh: true,
        });
    });

    it('refreshes nothing for a composed step or a failure the account state does not explain', async () => {
        const { store } = initStore();
        const { store: failing } = initStore({
            composeStep: mock(() => Promise.reject(new StakingAdapterError('gas-estimate-failed'))),
        });

        await compose(store);
        await compose(failing);

        expect(fetchAndUpdateAccountThunk).not.toHaveBeenCalled();
        expect(getStep(failing)?.error).toEqual({
            kind: 'compose-failed',
            code: 'gas-estimate-failed',
        });
    });

    it('drops the result when the session was replaced meanwhile', async () => {
        let store: Store | null = null;
        const started = initStore({
            composeStep: mock(() => {
                store?.dispatch(
                    stakingActions.sessionStarted({ session: { ...session, id: 'session-2' } }),
                );

                return Promise.resolve(composed);
            }),
        });

        store = started.store;

        const result = await compose(store);

        expect(result.payload).toBe('session-replaced');
        expect(started.actions.filter(stakingActions.stepComposed.match)).toEqual([]);
        expect(getStep(store)).toMatchObject({ status: 'pending', composeAttemptId: null });
    });

    it('drops the result when a newer compose started meanwhile', async () => {
        let store: Store | null = null;
        const newer = mockComposedStakingStep({ validityMs: 24_000 });
        let calls = 0;
        const started = initStore({
            composeStep: mock(async () => {
                calls += 1;

                if (calls > 1) return newer;

                await store?.dispatch(composeStakingStepThunk({ sessionKey })).unwrap();

                return composed;
            }),
        });

        store = started.store;

        const result = await compose(store);

        expect(result.payload).toBe('attempt-superseded');
        expect(getStep(store)).toMatchObject({ status: 'composed', composed: newer });
        expect(started.actions.filter(stakingActions.stepComposed.match)).toHaveLength(1);
    });

    it('throws on an invalid composed step outside production', async () => {
        const invalid = { ...composed, validityMs: 0 } as ComposedStakingStep;
        const { store, actions } = initStore({ composeStep: mock(() => Promise.resolve(invalid)) });
        const result = await compose(store);

        expect(composeStakingStepThunk.rejected.match(result)).toBe(true);
        expect(result.payload).toBeUndefined();
        expect(actions.filter(stakingActions.stepComposed.match)).toEqual([]);
    });
});
