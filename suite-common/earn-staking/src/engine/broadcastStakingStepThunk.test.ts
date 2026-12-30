import { type Middleware, type UnknownAction, combineReducers, isAction } from '@reduxjs/toolkit';

const attemptId = 'attempt-1';

import { type AnalyticsSharedEvents, events } from '@suite-common/analytics';
import { deviceInitialState } from '@suite-common/device';
import {
    StakingAdapterError,
    type StakingBroadcastResult,
    type StakingPendingTransaction,
    type StakingProductAdapter,
} from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockSignedStakingStep,
    mockStakingPendingTransaction,
    mockStakingPlan,
    mockStakingProductAdapter,
    mockStakingProductDescriptor,
    mockStakingStep,
} from '@suite-common/earn-staking-common/mocks';
import { messageSystemInitialState } from '@suite-common/message-system';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { notificationsActions } from '@suite-common/toast-notifications';
import {
    type BlockchainState,
    DEFAULT_BLOCKCHAIN,
    type TransactionsState,
    type WalletSettingsState,
    accountsActions,
    blockchainInitialState,
    fetchAndUpdateAccountThunk,
    initialWalletSettingsState,
    stellarContractTokensInitialState,
    transactionsActions,
    transactionsInitialState,
} from '@suite-common/wallet-core';
import type { FeesState } from '@suite-common/wallet-types';
import { mockGetTradedAccountKeys, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import { mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type BroadcastStakingStepThunkDeps,
    type BroadcastStakingStepThunkState,
    broadcastStakingStepThunk,
} from './broadcastStakingStepThunk';
import { trackStakingStepConfirmationThunk } from './trackStakingStepConfirmationThunk';
import {
    mockStakingProductRepository,
    mockStakingQueryClient,
    mockStakingServices,
    mockStakingSession,
    mockStakingState,
} from '../../mocks';
import { type StakingState, stakingActions, stakingReducer } from '../state/stakingReducer';
import { selectStakingSession } from '../state/stakingSessionSelectors';

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    fetchAndUpdateAccountThunk: jest.fn(() => () => Promise.resolve()),
}));
jest.mock('./trackStakingStepConfirmationThunk', () => ({
    trackStakingStepConfirmationThunk: jest.fn(() => () => Promise.resolve()),
}));

// As the Ethereum product reports its principal withdrawal.
const eth = mockStakingProductDescriptor({ transactionFlows: { withdraw: 'claim' } });
const account = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const awaitingPlan = mockStakingPlan({ steps: [mockStakingStep({ awaitConfirmation: true })] });
const session = mockStakingSession({ accountKey: account.key, plan: awaitingPlan });
const { key: sessionKey } = session;
const stake = { sessionKey, stepId: 'stake' };
const composed = mockComposedStakingStep();
const signed = mockSignedStakingStep();
const pendingTransaction = mockStakingPendingTransaction();
const blockchain: BlockchainState = blockchainInitialState;
const fees: FeesState = {
    [account.symbol]: {
        status: 'loaded',
        data: {
            blockHeight: 21_000_000,
            blockTime: 12,
            minFee: 1,
            maxFee: 100,
            minPriorityFee: 1,
            levels: [{ label: 'normal', feePerUnit: '2100000000', blocks: 3 }],
        },
    },
};

type InitStoreParams = {
    broadcastStep?: StakingProductAdapter['broadcastStep'];
    staking?: StakingState;
    middleware?: Middleware[];
    settings?: WalletSettingsState;
    blockchainHeight?: number;
    transactions?: TransactionsState;
};

const signedState = (
    sessionToSign = session,
    composedStep = composed,
    signingStartedAt = Date.now(),
    signedStep = signed,
): StakingState =>
    [
        stakingActions.stepComposed({ ...stake, attemptId, composed: composedStep }),
        stakingActions.stepSigning({ ...stake, attemptId, feeLevel: 'normal', signingStartedAt }),
        stakingActions.stepSigned({ ...stake, attemptId, signed: signedStep }),
    ].reduce(stakingReducer, mockStakingState({ descriptors: [eth], sessions: [sessionToSign] }));

const initStore = ({
    broadcastStep = mock(() => Promise.resolve({ txid: 'tx1', pendingTransaction: null })),
    staking = signedState(),
    middleware = [],
    settings = initialWalletSettingsState,
    blockchainHeight = 21_000_000,
    transactions = transactionsInitialState,
}: InitStoreParams = {}) => {
    const adapter = mockStakingProductAdapter({ descriptor: eth, broadcastStep });
    const analytics = mockAnalytics<AnalyticsSharedEvents>();
    const actions: UnknownAction[] = [];
    const recorder: Middleware = () => next => action => {
        if (isAction(action)) actions.push(action);

        return next(action);
    };
    const root = createTestCompositionRoot<
        BroadcastStakingStepThunkDeps,
        BroadcastStakingStepThunkState
    >({
        services: () => ({
            staking: mockStakingServices({
                stakingProductRepository: mockStakingProductRepository({
                    get: mock(() => adapter),
                }),
            }),
            analytics,
            getTradedAccountKeys: mockGetTradedAccountKeys(),
            queryClient: mockStakingQueryClient(),
        }),
        middleware: [recorder, ...middleware],
        reducer: {
            earn: combineReducers({ staking: stakingReducer }),
            wallet: combineReducers({
                accounts: (state = [account], action: UnknownAction) =>
                    accountsActions.removeAccount.match(action) ? [] : state,
                blockchain: (
                    state = {
                        ...blockchain,
                        [account.symbol]: { ...DEFAULT_BLOCKCHAIN, blockHeight: blockchainHeight },
                    },
                ) => state,
                stellarContractTokens: (state = stellarContractTokensInitialState) => state,
                transactions: (state = transactions) => state,
                settings: (state = settings) => state,
                fees: (state = fees) => state,
            }),
            device: (state = deviceInitialState) => state,
            notifications: (state = []) => state,
            tokenDefinitions: (state = {}) => state,
            messageSystem: (state = messageSystemInitialState) => state,
        },
        preloadedState: { earn: { staking } },
    });

    return { store: root.services.store, adapter, actions, analytics };
};

type Store = ReturnType<typeof initStore>['store'];

const getStep = (store: Store) => selectStakingSession(store.getState(), sessionKey)?.steps[0];

// The signature the review showed, as the hook hands it to the broadcast.
const reviewed = (signedSession = session) => ({
    sessionKey: signedSession.key,
    attempt: {
        sessionId: signedSession.id,
        stepId: signedSession.plan.steps[0]?.id ?? '',
        attemptId,
    },
});

const broadcast = (store: Store) => store.dispatch(broadcastStakingStepThunk(reviewed()));

const broadcastStatuses = (actions: UnknownAction[]) =>
    actions
        .filter(transactionsActions.transactionBroadcastStatus.match)
        .map(action => action.payload);

describe('broadcastStakingStepThunk', () => {
    beforeEach(() => {
        jest.spyOn(console, 'warn').mockImplementation(() => {});
        jest.mocked(fetchAndUpdateAccountThunk).mockClear();
        jest.mocked(trackStakingStepConfirmationThunk).mockClear();
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('broadcasts the signed step, notifies the earn bookkeeping and tracks the confirmation', async () => {
        const { store, adapter, actions } = initStore();
        const result = await broadcast(store);

        expect(broadcastStakingStepThunk.fulfilled.match(result)).toBe(true);
        expect(result.payload).toEqual({ txid: 'tx1' });
        expect(adapter.broadcastStep).toHaveBeenCalledWith({
            account,
            plan: awaitingPlan,
            step: awaitingPlan.steps[0],
            transactions: [],
            productInfo: null,
            composedStep: composed,
            feeLevel: 'normal',
            signedStep: signed,
            isMevProtectionEnabled: true,
        });
        expect(getStep(store)).toMatchObject({ status: 'awaiting', txid: 'tx1', error: null });
        expect(broadcastStatuses(actions)).toEqual([
            expect.objectContaining({ account, txid: 'tx1', flow: 'stake', status: 'success' }),
        ]);
        expect(actions).toContainEqual(
            expect.objectContaining({
                payload: expect.objectContaining({ type: 'tx-staked', txid: 'tx1' }),
            }),
        );
        expect(trackStakingStepConfirmationThunk).toHaveBeenCalledWith({
            sessionKey,
            stepId: 'stake',
        });
        expect(fetchAndUpdateAccountThunk).not.toHaveBeenCalled();
    });

    it('hands the kit back the payload it kept from its signature', async () => {
        const signedWithPayload = mockSignedStakingStep({ signedPayload: { fee: '175049' } });
        const { store, adapter } = initStore({
            staking: signedState(session, composed, Date.now(), signedWithPayload),
        });

        await broadcast(store);

        expect(adapter.broadcastStep).toHaveBeenCalledWith(
            expect.objectContaining({ signedStep: signedWithPayload }),
        );
    });

    it('adds the placeholder the adapter returned, stamped for the transactions reducer', async () => {
        const { store, actions } = initStore({
            broadcastStep: mock(() => Promise.resolve({ txid: 'tx1', pendingTransaction })),
        });

        await broadcast(store);

        const added = actions.filter(transactionsActions.addTransaction.match);

        expect(added).toHaveLength(1);
        expect(added[0]?.payload).toMatchObject({
            account,
            transactions: [
                {
                    ...pendingTransaction,
                    txid: 'tx1',
                    blockHeight: undefined,
                    blockTime: expect.any(Number) as number,
                    deadline: 21_000_075,
                    descriptor: account.descriptor,
                    symbol: account.symbol,
                },
            ],
        });
        expect(store.getState().wallet.transactions.transactions).toEqual({});
    });

    it.each([
        {
            name: 'a malformed placeholder',
            result: { txid: 'tx1', pendingTransaction: { type: 'sent' } },
        },
        { name: 'no placeholder key', result: { txid: 'tx1' } },
    ])('keeps a push that went through when the adapter returns $name', async ({ result }) => {
        const { store, actions } = initStore({
            broadcastStep: mock(() => Promise.resolve(result as unknown as StakingBroadcastResult)),
        });

        const broadcastResult = await broadcast(store);

        expect(broadcastResult.payload).toEqual({ txid: 'tx1' });
        expect(getStep(store)).toMatchObject({ status: 'awaiting', txid: 'tx1', error: null });
        expect(actions.filter(transactionsActions.addTransaction.match)).toEqual([]);
        expect(actions.filter(notificationsActions.addToast.match)).not.toContainEqual(
            expect.objectContaining({
                payload: expect.objectContaining({ type: 'broadcast-tx-error' }),
            }),
        );
        expect(trackStakingStepConfirmationThunk).toHaveBeenCalledWith({
            sessionKey,
            stepId: 'stake',
        });
        expect(console.warn).toHaveBeenCalledWith(
            expect.stringMatching(/^Staking step stake placeholder dropped: /),
        );
    });

    it('takes the fee info height for the deadline before the blockchain connects', async () => {
        const { store, actions } = initStore({
            broadcastStep: mock(() => Promise.resolve({ txid: 'tx1', pendingTransaction })),
            blockchainHeight: 0,
        });

        await broadcast(store);

        expect(actions.filter(transactionsActions.addTransaction.match)[0]?.payload).toMatchObject({
            transactions: [expect.objectContaining({ deadline: 21_000_075 })],
        });
    });

    it('adds no placeholder for a transaction the backend reported during the push', async () => {
        const { store, actions } = initStore({
            broadcastStep: mock(() => Promise.resolve({ txid: 'tx1', pendingTransaction })),
            transactions: {
                ...transactionsInitialState,
                transactions: {
                    [account.key]: [
                        {
                            ...pendingTransaction,
                            txid: 'tx1',
                            blockTime: 1,
                            descriptor: account.descriptor,
                            deviceState: account.deviceState,
                            symbol: account.symbol,
                        },
                    ],
                },
            },
        });

        await broadcast(store);

        expect(actions.filter(transactionsActions.addTransaction.match)).toEqual([]);
        expect(trackStakingStepConfirmationThunk).toHaveBeenCalledWith({
            sessionKey,
            stepId: 'stake',
        });
    });

    it('leaves the history of an account removed during the push alone', async () => {
        let store: Store | null = null;
        const started = initStore({
            broadcastStep: mock(() => {
                store?.dispatch(accountsActions.removeAccount([account]));

                return Promise.resolve({ txid: 'tx1', pendingTransaction });
            }),
        });

        store = started.store;

        const result = await broadcast(store);

        expect(result.payload).toEqual({ txid: 'tx1' });
        expect(started.actions.filter(transactionsActions.addTransaction.match)).toEqual([]);
        expect(store.getState().wallet.transactions.transactions).toEqual({});
        expect(trackStakingStepConfirmationThunk).not.toHaveBeenCalled();
        expect(fetchAndUpdateAccountThunk).not.toHaveBeenCalled();
    });

    it('reports the broadcast of an account removed during the push, but tracks nothing', async () => {
        let store: Store | null = null;
        const started = initStore({
            broadcastStep: mock(() => {
                store?.dispatch(accountsActions.removeAccount([account]));

                return Promise.resolve({ txid: 'tx1', pendingTransaction: null });
            }),
        });

        store = started.store;

        const result = await broadcast(store);

        expect(result.payload).toEqual({ txid: 'tx1' });
        expect(broadcastStatuses(started.actions)).toEqual([]);
        expect(started.actions.filter(notificationsActions.addToast.match)).toEqual([]);
        expect(started.analytics.report).toHaveBeenCalledWith({
            type: events.transactionBroadcastStatusEvent.name,
            payload: {
                stage: 'broadcast',
                status: 'success',
                networkSymbol: account.symbol,
                flow: 'stake',
                isCancellation: false,
                isRbf: false,
            },
        });
    });

    describe('an Ethereum placeholder', () => {
        const signedWithNonce = mockSignedStakingStep({
            details: { kind: 'ethereum', nonce: '12' },
        });
        const ownInput = { n: 0, addresses: [account.descriptor], isAddress: true };
        const ethereumSpecific: NonNullable<StakingPendingTransaction['ethereumSpecific']> = {
            status: -1,
            nonce: 12,
            gasLimit: 220_000,
            gasPrice: '2100000000',
            data: '0x',
        };
        const signedPlaceholder = mockStakingPendingTransaction({
            ethereumSpecific,
            details: { vin: [ownInput], vout: [], size: 0, totalInput: '0', totalOutput: '0' },
        });

        const broadcastPlaceholder = async (placeholder: StakingPendingTransaction) => {
            const { store, actions } = initStore({
                staking: signedState(session, composed, Date.now(), signedWithNonce),
                broadcastStep: mock(() =>
                    Promise.resolve({ txid: 'tx1', pendingTransaction: placeholder }),
                ),
            });

            await broadcast(store);

            return actions.filter(transactionsActions.addTransaction.match);
        };

        it('is added when the account signed it under the signed nonce', async () => {
            expect(await broadcastPlaceholder(signedPlaceholder)).toHaveLength(1);
        });

        it.each<{ name: string; placeholder: StakingPendingTransaction }>([
            { name: 'without a nonce', placeholder: mockStakingPendingTransaction() },
            {
                name: 'under another nonce',
                placeholder: {
                    ...signedPlaceholder,
                    ethereumSpecific: { ...ethereumSpecific, nonce: 13 },
                },
            },
            {
                name: 'without the account among its inputs',
                placeholder: {
                    ...signedPlaceholder,
                    details: { ...signedPlaceholder.details, vin: [] },
                },
            },
        ])('is dropped $name', async ({ placeholder }) => {
            expect(await broadcastPlaceholder(placeholder)).toEqual([]);
        });
    });

    it('adds no placeholder when the adapter returns none', async () => {
        const { store, actions } = initStore();

        await broadcast(store);

        expect(actions.filter(transactionsActions.addTransaction.match)).toEqual([]);
    });

    it('reports the flow the product names for the operation', async () => {
        const withdrawPlan = mockStakingPlan({
            operation: 'withdraw',
            amount: null,
            steps: [mockStakingStep({ id: 'withdraw', kind: 'withdraw' })],
        });
        const withdrawSession = mockStakingSession({ accountKey: account.key, plan: withdrawPlan });
        const { store, actions } = initStore({
            staking: [
                stakingActions.stepComposed({
                    sessionKey: withdrawSession.key,
                    stepId: 'withdraw',
                    attemptId,
                    composed,
                }),
                stakingActions.stepSigning({
                    sessionKey: withdrawSession.key,
                    stepId: 'withdraw',
                    attemptId,
                    feeLevel: 'normal',
                    signingStartedAt: Date.now(),
                }),
                stakingActions.stepSigned({
                    sessionKey: withdrawSession.key,
                    stepId: 'withdraw',
                    attemptId,
                    signed,
                }),
            ].reduce(
                stakingReducer,
                mockStakingState({ descriptors: [eth], sessions: [withdrawSession] }),
            ),
        });

        await store.dispatch(broadcastStakingStepThunk(reviewed(withdrawSession)));

        expect(broadcastStatuses(actions)).toEqual([
            expect.objectContaining({ account, txid: 'tx1', flow: 'claim', status: 'success' }),
        ]);
    });

    it('reports the flow the step names, whatever the operation of its plan', async () => {
        const freezePlan = mockStakingPlan({
            steps: [
                mockStakingStep({ id: 'freeze', kind: 'freeze', transactionFlow: 'freeze' }),
                mockStakingStep({ id: 'vote', kind: 'vote' }),
            ],
        });
        const freezeSession = mockStakingSession({ accountKey: account.key, plan: freezePlan });
        const freeze = { sessionKey: freezeSession.key, stepId: 'freeze', attemptId };
        const { store, actions } = initStore({
            staking: [
                stakingActions.stepComposed({ ...freeze, composed }),
                stakingActions.stepSigning({
                    ...freeze,
                    feeLevel: 'normal',
                    signingStartedAt: Date.now(),
                }),
                stakingActions.stepSigned({ ...freeze, signed }),
            ].reduce(
                stakingReducer,
                mockStakingState({ descriptors: [eth], sessions: [freezeSession] }),
            ),
        });

        await store.dispatch(broadcastStakingStepThunk(reviewed(freezeSession)));

        expect(broadcastStatuses(actions)).toEqual([
            expect.objectContaining({ account, txid: 'tx1', flow: 'freeze', status: 'success' }),
        ]);
    });

    it('resolves the MEV protection flag from the wallet setting', async () => {
        const { store, adapter } = initStore({
            settings: { ...initialWalletSettingsState, mevProtection: false },
        });

        await broadcast(store);

        expect(adapter.broadcastStep).toHaveBeenCalledWith(
            expect.objectContaining({ isMevProtectionEnabled: false }),
        );
    });

    it('completes a step that needs no confirmation and refreshes the account once', async () => {
        const plainSession = mockStakingSession({ accountKey: account.key });
        const { store } = initStore({ staking: signedState(plainSession) });

        await store.dispatch(broadcastStakingStepThunk(reviewed(plainSession)));

        expect(selectStakingSession(store.getState(), plainSession.key)?.steps[0]).toMatchObject({
            status: 'done',
            txid: 'tx1',
        });
        expect(fetchAndUpdateAccountThunk).toHaveBeenCalledWith({ accountKey: account.key });
        expect(trackStakingStepConfirmationThunk).not.toHaveBeenCalled();
    });

    it('refuses an expired signature and returns the step to composed', async () => {
        const { store, adapter, actions } = initStore({
            staking: signedState(session, mockComposedStakingStep({ validityMs: 24_000 }), 1),
        });
        const result = await broadcast(store);

        expect(result.payload).toBe('step-expired');
        expect(adapter.broadcastStep).not.toHaveBeenCalled();
        expect(getStep(store)).toMatchObject({
            status: 'composed',
            error: { kind: 'expired', code: null },
        });
        expect(broadcastStatuses(actions)).toEqual([]);
        expect(fetchAndUpdateAccountThunk).not.toHaveBeenCalled();
    });

    it('refuses a signature at the very moment it expires', async () => {
        jest.spyOn(Date, 'now').mockReturnValue(1_777_000_024_000);

        const { store, adapter } = initStore({
            staking: signedState(
                session,
                mockComposedStakingStep({ validityMs: 24_000 }),
                1_777_000_000_000,
            ),
        });
        const result = await broadcast(store);

        expect(result.payload).toBe('step-expired');
        expect(adapter.broadcastStep).not.toHaveBeenCalled();
    });

    it('rejects when the broadcasting dispatch was refused, without a push', async () => {
        const dropBroadcasting: Middleware = () => next => action =>
            stakingActions.stepBroadcasting.match(action) ? action : next(action);
        const { store, adapter } = initStore({ middleware: [dropBroadcasting] });

        const result = await broadcast(store);

        expect(result.payload).toBe('step-not-ready');
        expect(adapter.broadcastStep).not.toHaveBeenCalled();
        expect(getStep(store)?.status).toBe('signed');
    });

    it('rejects a step that is not signed', async () => {
        const { store, adapter } = initStore({
            staking: mockStakingState({ descriptors: [eth], sessions: [session] }),
        });
        const result = await broadcast(store);

        expect(result.payload).toBe('step-not-ready');
        expect(adapter.broadcastStep).not.toHaveBeenCalled();
    });

    it('notifies and tracks the step when preparing the placeholder throws', async () => {
        // The action creator enriches the transaction for the account history, as the RBF
        // params read the inputs; that is where a malformed placeholder throws.
        jest.spyOn(transactionsActions, 'addTransaction').mockImplementation(() => {
            throw new TypeError('enrichment failed');
        });
        const { store, actions } = initStore({
            broadcastStep: mock(() => Promise.resolve({ txid: 'tx1', pendingTransaction })),
        });

        const result = await broadcast(store);

        expect(result.payload).toEqual({ txid: 'tx1' });
        expect(getStep(store)).toMatchObject({ status: 'awaiting', txid: 'tx1' });
        expect(broadcastStatuses(actions)).toEqual([
            expect.objectContaining({ txid: 'tx1', flow: 'stake', status: 'success' }),
        ]);
        expect(trackStakingStepConfirmationThunk).toHaveBeenCalledWith({
            sessionKey,
            stepId: 'stake',
        });
        expect(console.warn).toHaveBeenCalledWith(
            'Staking step stake placeholder not added: TypeError',
        );
    });

    it('broadcasts the signing attempt it was given', async () => {
        const { store, adapter } = initStore();

        const result = await store.dispatch(broadcastStakingStepThunk(reviewed()));

        expect(result.payload).toEqual({ txid: 'tx1' });
        expect(adapter.broadcastStep).toHaveBeenCalledTimes(1);
    });

    it.each([
        {
            name: 'another session',
            attempt: { sessionId: 'session-old', stepId: 'stake', attemptId },
        },
        {
            name: 'another signing attempt',
            attempt: { sessionId: session.id, stepId: 'stake', attemptId: 'attempt-old' },
        },
    ])('refuses a confirmation of $name and leaves the signature as it is', async ({ attempt }) => {
        const { store, adapter, actions } = initStore();

        const result = await store.dispatch(broadcastStakingStepThunk({ sessionKey, attempt }));

        expect(result.payload).toBe('attempt-superseded');
        expect(adapter.broadcastStep).not.toHaveBeenCalled();
        expect(getStep(store)).toMatchObject({ status: 'signed', attemptId, signed, error: null });
        expect(broadcastStatuses(actions)).toEqual([]);
    });

    it('keeps the signature after a failed broadcast, reports it and refreshes the account', async () => {
        const { store, actions } = initStore({
            broadcastStep: mock(() => Promise.reject(new StakingAdapterError('report-failed'))),
        });
        const result = await broadcast(store);

        expect(result.payload).toBe('adapter-failed');
        expect(getStep(store)).toMatchObject({
            status: 'signed',
            attemptId,
            signed,
            error: { kind: 'broadcast-failed', code: 'report-failed' },
        });
        expect(broadcastStatuses(actions)).toEqual([
            expect.objectContaining({ account, flow: 'stake', status: 'error' }),
        ]);
        expect(actions.filter(notificationsActions.addToast.match)).toEqual([
            expect.objectContaining({
                payload: expect.objectContaining({
                    type: 'broadcast-tx-error',
                    error: 'report-failed',
                }),
            }),
        ]);
        expect(fetchAndUpdateAccountThunk).toHaveBeenCalledWith({ accountKey: account.key });
        expect(trackStakingStepConfirmationThunk).not.toHaveBeenCalled();
        expect(console.warn).toHaveBeenCalledWith(
            'Staking step stake broadcast failed: report-failed',
        );
    });

    it('composes the step again when the account no longer allows its signature', async () => {
        const { store } = initStore({
            broadcastStep: mock(() =>
                Promise.reject(
                    new StakingAdapterError('composed-step-stale', { isAccountStale: true }),
                ),
            ),
        });

        expect((await broadcast(store)).payload).toBe('adapter-failed');
        expect(getStep(store)).toMatchObject({
            status: 'pending',
            composeAttemptId: null,
            error: { kind: 'broadcast-failed', code: 'composed-step-stale' },
        });
        expect(getStep(store)).not.toHaveProperty('signed');
        expect(fetchAndUpdateAccountThunk).toHaveBeenCalledWith({
            accountKey: account.key,
            forceFullRefresh: true,
        });
        expect(trackStakingStepConfirmationThunk).not.toHaveBeenCalled();
    });

    it.each([
        { name: 'no result', result: undefined },
        { name: 'no txid', result: {} },
        { name: 'an empty txid', result: { txid: '' } },
    ])('keeps the signature when the adapter resolves with $name', async ({ result }) => {
        const { store, actions } = initStore({
            broadcastStep: mock(() => Promise.resolve(result as unknown as StakingBroadcastResult)),
        });

        expect((await broadcast(store)).payload).toBe('adapter-failed');
        expect(getStep(store)).toMatchObject({
            status: 'signed',
            signed,
            error: { kind: 'broadcast-failed', code: null },
        });
        expect(actions.filter(stakingActions.stepBroadcast.match)).toEqual([]);
        expect(broadcastStatuses(actions)).toEqual([
            expect.objectContaining({ account, flow: 'stake', status: 'error' }),
        ]);
        expect(trackStakingStepConfirmationThunk).not.toHaveBeenCalled();
    });

    it('rebroadcasts the same signature after a failed attempt', async () => {
        let pushes = 0;
        const { store, adapter } = initStore({
            broadcastStep: mock<StakingProductAdapter['broadcastStep']>(() => {
                pushes += 1;

                return pushes === 1
                    ? Promise.reject(new StakingAdapterError('push-timeout'))
                    : Promise.resolve({ txid: 'tx1', pendingTransaction: null });
            }),
        });

        await broadcast(store);

        const result = await broadcast(store);

        expect(result.payload).toEqual({ txid: 'tx1' });
        expect(getStep(store)).toMatchObject({ status: 'awaiting', txid: 'tx1', error: null });
        expect(adapter.broadcastStep).toHaveBeenCalledTimes(2);
        expect(adapter.broadcastStep).toHaveBeenLastCalledWith(
            expect.objectContaining({ signedStep: signed }),
        );
    });
});
