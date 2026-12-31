import { type Middleware, type UnknownAction, combineReducers, isAction } from '@reduxjs/toolkit';

import { type AnalyticsSharedEvents, events } from '@suite-common/analytics';
import { deviceInitialState } from '@suite-common/device';
import {
    STAKING_SIGNING_ERROR_CODES,
    StakingAdapterError,
    type StakingBroadcastResult,
    type StakingDeviceCall,
    type StakingFeeLevelLabel,
    type StakingProductAdapter,
} from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockStakingPendingTransaction,
    mockStakingPlan,
    mockStakingPosition,
    mockStakingProductAdapter,
    mockStakingProductDescriptor,
    mockStakingProductInfo,
    mockStakingStep,
    mockStakingVoteAllocation,
} from '@suite-common/earn-staking-common/mocks';
import { geolocationReducer } from '@suite-common/geolocation';
import { messageSystemInitialState } from '@suite-common/message-system';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    blockchainInitialState,
    fetchAndUpdateAccountThunk,
    handleEarnTransactionReplacementThunk,
    initialWalletSettingsState,
    stellarContractTokensInitialState,
    transactionsActions,
    transactionsInitialState,
} from '@suite-common/wallet-core';
import type { FeesState } from '@suite-common/wallet-types';
import { mockGetTradedAccountKeys, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import { mock } from '@trezor/dependency-injection';
import type {
    PrecomposedTransactionFinalBumpFeeRbf,
    PrecomposedTransactionFinalCancelRbf,
    WalletAccountTransaction,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type BroadcastStakingStepThunkDeps,
    type BroadcastStakingStepThunkState,
    broadcastStakingStepThunk,
} from './broadcastStakingStepThunk';
import { cancelStakingStepThunk } from './cancelStakingStepThunk';
import { composeStakingStepThunk } from './composeStakingStepThunk';
import { discardStakingSessionThunk } from './discardStakingSessionThunk';
import { planStakingOperationThunk } from './planStakingOperationThunk';
import { type SignStakingStepThunkState, signStakingStepThunk } from './signStakingStepThunk';
import {
    MOCK_STAKING_DEVICE_CALL_ID,
    mockStakingDeviceAccess,
    mockStakingDeviceAccessRun,
    mockStakingProductRepository,
    mockStakingQueryClient,
    mockStakingServices,
    mockStakingState,
} from '../../mocks';
import {
    type StakingDeviceAccess,
    type StakingDeviceAccessDeps,
    createStakingDeviceAccess,
} from '../createStakingDeviceAccess';
import { type StakingMiddlewareDeps, prepareStakingMiddleware } from '../state/stakingMiddleware';
import { stakingReducer } from '../state/stakingReducer';
import { selectStakingPositionsByAccount } from '../state/stakingSelectors';
import { getStakingSessionKey } from '../state/stakingSessionKey';
import {
    getStakingCurrentStep,
    selectIsStakingSessionActive,
    selectStakingCurrentStep,
    selectStakingReview,
    selectStakingSession,
} from '../state/stakingSessionSelectors';

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    fetchAndUpdateAccountThunk: jest.fn(() => () => Promise.resolve()),
}));

const eth = mockStakingProductDescriptor();
// Enough for every mocked quote, so only a test that drops it meets the balance check.
const account = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    balance: '10000000000000000000',
    availableBalance: '10000000000000000000',
});
const position = mockStakingPosition();
const productInfo = mockStakingProductInfo();
const plan = mockStakingPlan({
    steps: [
        mockStakingStep({ id: 'freeze', kind: 'freeze', awaitConfirmation: true }),
        mockStakingStep({ id: 'vote', kind: 'vote' }),
    ],
});
const sessionKey = getStakingSessionKey({
    accountKey: account.key,
    productId: eth.id,
    operation: 'stake',
});
const planParams = {
    accountKey: account.key,
    productId: eth.id,
    operation: 'stake' as const,
    amount: plan.amount,
    options: {},
};
const SOLANA_VALIDITY_MS = 24_000;
const POLL_INTERVAL_MS = 3_000;
const deviceState = {
    ...deviceInitialState,
    selectedDevice: mockSuiteDevice({
        path: '1',
        state: { staticSessionId: account.deviceState },
        connected: true,
        available: true,
    }),
};
// Loaded fee info, so a compose reads the reducer and fetches nothing.
const feesState: FeesState = {
    [asNetworkSymbol('eth')]: {
        status: 'loaded',
        data: {
            blockHeight: 21_000_000,
            blockTime: 12,
            minFee: 1,
            maxFee: 100,
            minPriorityFee: 1,
            levels: [{ label: 'normal', feePerUnit: '2100000000', feeLimit: '21000', blocks: 3 }],
        },
    },
};

type State = BroadcastStakingStepThunkState & SignStakingStepThunkState;
type Extra = BroadcastStakingStepThunkDeps & StakingMiddlewareDeps;
type PrivilegedConnect = ReturnType<StakingDeviceAccessDeps['getTrezorConnect']>;

const createTransaction = (
    overrides: Partial<WalletAccountTransaction> = {},
): WalletAccountTransaction => ({
    type: 'sent',
    txid: 'tx-freeze',
    amount: '1000000000000000000',
    fee: '462000000000000',
    blockHeight: 100,
    targets: [],
    tokens: [],
    internalTransfers: [],
    details: { vin: [], vout: [], size: 0, totalInput: '0', totalOutput: '0' },
    descriptor: account.descriptor,
    deviceState: account.deviceState,
    symbol: account.symbol,
    ...overrides,
});

const rbfBase = {
    type: 'final' as const,
    totalSpent: '1000500000000000000',
    fee: '500000000000000',
    feePerByte: '2.5',
    bytes: 0,
    inputs: [],
    outputs: [],
    outputsPermutation: [],
    prevTxid: 'tx-freeze',
};
const bumpFee: PrecomposedTransactionFinalBumpFeeRbf = {
    ...rbfBase,
    rbfType: 'bump-fee',
    feeDifference: '38000000000000',
    useNativeRbf: false,
};
const cancelRbf: PrecomposedTransactionFinalCancelRbf = { ...rbfBase, rbfType: 'cancel' };

type AdapterOverrides = Partial<StakingProductAdapter>;

const deviceCalls: StakingDeviceCall[] = [];

const createAdapter = (overrides: AdapterOverrides = {}) =>
    mockStakingProductAdapter({
        descriptor: eth,
        getPosition: mock(() => position),
        planOperation: mock(() => Promise.resolve(plan)),
        composeStep: mock(({ step }) =>
            Promise.resolve(mockComposedStakingStep({ unsignedTx: { step: step.id } })),
        ),
        // As a kit signs: the device call through the engine, which records what it handed over.
        signStep: mock<StakingProductAdapter['signStep']>(({ step, runOnDevice }) =>
            runOnDevice((deviceCall: StakingDeviceCall) => {
                deviceCalls.push(deviceCall);

                return Promise.resolve({ serializedTx: `signed-${step.id}`, details: null });
            }),
        ),
        broadcastStep: mock(({ step }) =>
            Promise.resolve({ txid: `tx-${step.id}`, pendingTransaction: null }),
        ),
        ...overrides,
    });

const transactionsReducer = (
    state: State['wallet']['transactions'] = transactionsInitialState,
    action: UnknownAction,
): State['wallet']['transactions'] =>
    transactionsActions.addTransaction.match(action)
        ? {
              ...state,
              transactions: {
                  ...state.transactions,
                  [action.payload.account.key]: action.payload.transactions,
              },
          }
        : state;

type InitStoreParams = {
    adapter?: AdapterOverrides;
    deviceAccess?: StakingDeviceAccess;
};

const initStore = ({
    adapter: adapterOverrides = {},
    deviceAccess = mockStakingDeviceAccess(),
}: InitStoreParams = {}) => {
    const adapter = createAdapter(adapterOverrides);
    const analytics = mockAnalytics<AnalyticsSharedEvents>();
    const actions: UnknownAction[] = [];
    const recorder: Middleware = () => next => action => {
        if (isAction(action)) actions.push(action);

        return next(action);
    };
    let getExtra: () => Extra = () => {
        throw new Error('Services are not composed yet');
    };
    const root = createTestCompositionRoot<Extra, State>({
        services: () => {
            const services: Extra['services'] = {
                staking: mockStakingServices({
                    stakingProductRepository: mockStakingProductRepository({
                        get: mock(() => adapter),
                        list: mock(() => [adapter]),
                        listBySymbol: mock(() => [adapter]),
                        isSupportedSymbol: mock(() => true),
                    }),
                    deviceAccess,
                }),
                queryClient: mockStakingQueryClient({ productInfo: { [eth.id]: productInfo } }),
                analytics,
                getTradedAccountKeys: mockGetTradedAccountKeys(),
            };

            getExtra = () => ({ services });

            return services;
        },
        middleware: [recorder, prepareStakingMiddleware(() => getExtra())],
        reducer: {
            earn: combineReducers({ staking: stakingReducer }),
            wallet: combineReducers({
                accounts: (state = [account]) => state,
                blockchain: (state = blockchainInitialState) => state,
                stellarContractTokens: (state = stellarContractTokensInitialState) => state,
                transactions: transactionsReducer,
                settings: (state = initialWalletSettingsState) => state,
                fees: (state = feesState) => state,
            }),
            device: (state = deviceState) => state,
            notifications: (state = []) => state,
            tokenDefinitions: (state = {}) => state,
            geolocation: geolocationReducer,
            messageSystem: (state = messageSystemInitialState) => state,
        },
        preloadedState: { earn: { staking: mockStakingState({ descriptors: [eth] }) } },
    });
    const { store } = root.services;

    return { store, adapter, analytics, actions };
};

type Store = ReturnType<typeof initStore>['store'];

const getStep = (store: Store, stepId: string) =>
    selectStakingSession(store.getState(), sessionKey)?.steps.find(step => step.id === stepId);

const planStake = (store: Store) => store.dispatch(planStakingOperationThunk(planParams)).unwrap();

const compose = (store: Store) => store.dispatch(composeStakingStepThunk({ sessionKey })).unwrap();

// The quote the current step offers, as the hook hands it to the signing.
const signParams = (store: Store, feeLevel: StakingFeeLevelLabel = 'normal') => {
    const session = selectStakingSession(store.getState(), sessionKey);
    const step = session === null ? null : getStakingCurrentStep(session);

    return {
        sessionKey,
        feeLevel,
        sessionId: session?.id ?? '',
        stepId: step?.id ?? '',
        quoteId: step?.status === 'composed' ? step.quoteId : '',
    };
};

// The signature the review showed, as the hook hands it to the broadcast.
const reviewed = (store: Store) => {
    const session = selectStakingSession(store.getState(), sessionKey);
    const step = session === null ? null : getStakingCurrentStep(session);

    return {
        sessionKey,
        attempt: {
            sessionId: session?.id ?? '',
            stepId: step?.id ?? '',
            attemptId: step !== null && 'attemptId' in step ? step.attemptId : '',
        },
    };
};

const sign = (store: Store) => store.dispatch(signStakingStepThunk(signParams(store))).unwrap();

const broadcast = (store: Store) =>
    store.dispatch(broadcastStakingStepThunk(reviewed(store))).unwrap();

const runStep = async (store: Store) => {
    await compose(store);
    await sign(store);

    return broadcast(store);
};

const mine = (store: Store, transaction: WalletAccountTransaction) =>
    store.dispatch(transactionsActions.addTransaction({ account, transactions: [transaction] }));

const replace = (
    store: Store,
    precomposedTransaction:
        PrecomposedTransactionFinalBumpFeeRbf | PrecomposedTransactionFinalCancelRbf,
    txid: string,
) =>
    store.dispatch(
        handleEarnTransactionReplacementThunk.pending('request', {
            account,
            precomposedTransaction,
            txid,
        }),
    );

const settleTracking = () => jest.advanceTimersByTimeAsync(POLL_INTERVAL_MS);

// The first device call waits in the queue, as a mobile signing does behind another device
// operation, until the test releases it; later calls run at once.
const createQueuedDeviceAccess = () => {
    let releaseQueued: (() => void) | null = null;
    const deviceAccess = mockStakingDeviceAccess({
        run: mockStakingDeviceAccessRun((_attemptId, callback) => {
            if (releaseQueued !== null) return callback(MOCK_STAKING_DEVICE_CALL_ID);

            return new Promise((resolve, reject) => {
                releaseQueued = () =>
                    Promise.resolve()
                        .then(() => callback(MOCK_STAKING_DEVICE_CALL_ID))
                        .then(resolve, reject);
            });
        }),
    });

    return { deviceAccess, release: () => releaseQueued?.() };
};

const broadcastStatuses = (actions: UnknownAction[]) =>
    actions
        .filter(transactionsActions.transactionBroadcastStatus.match)
        .map(action => action.payload);

describe('staking engine', () => {
    beforeEach(() => {
        deviceCalls.splice(0);
        jest.useFakeTimers();
        jest.spyOn(console, 'warn').mockImplementation(() => {});
        jest.mocked(fetchAndUpdateAccountThunk).mockClear();
    });

    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    it('runs a two-step plan: the second step waits for the first to confirm', async () => {
        const { store, adapter, actions } = initStore();

        expect(await planStake(store)).toBe(sessionKey);
        expect(selectStakingCurrentStep(store.getState(), sessionKey)?.id).toBe('freeze');

        await compose(store);
        await sign(store);

        expect(selectStakingReview(store.getState())).toMatchObject({
            session: { key: sessionKey },
            step: { id: 'freeze', status: 'signed' },
        });

        expect(await broadcast(store)).toEqual({ txid: 'tx-freeze' });
        expect(getStep(store, 'freeze')).toMatchObject({ status: 'awaiting', txid: 'tx-freeze' });
        expect(selectStakingReview(store.getState())).toBeNull();
        expect(selectIsStakingSessionActive(store.getState(), sessionKey)).toBe(true);
        expect(selectStakingCurrentStep(store.getState(), sessionKey)?.id).toBe('freeze');
        expect((await store.dispatch(planStakingOperationThunk(planParams))).payload).toBe(
            'session-active',
        );
        expect((await store.dispatch(composeStakingStepThunk({ sessionKey }))).payload).toBe(
            'step-not-ready',
        );

        mine(store, createTransaction());
        await settleTracking();

        expect(getStep(store, 'freeze')).toMatchObject({ status: 'done', txid: 'tx-freeze' });
        expect(selectStakingCurrentStep(store.getState(), sessionKey)?.id).toBe('vote');
        expect(selectStakingPositionsByAccount(store.getState(), account.key)).toEqual([position]);

        expect(await runStep(store)).toEqual({ txid: 'tx-vote' });

        expect(getStep(store, 'vote')).toMatchObject({ status: 'done', txid: 'tx-vote' });
        expect(selectStakingCurrentStep(store.getState(), sessionKey)).toBeNull();
        expect(selectIsStakingSessionActive(store.getState(), sessionKey)).toBe(false);
        expect(adapter.signStep).toHaveBeenCalledTimes(2);
        expect(broadcastStatuses(actions).map(status => status.status)).toEqual([
            'success',
            'success',
        ]);
        expect(fetchAndUpdateAccountThunk).toHaveBeenCalledWith({ accountKey: account.key });

        await store.dispatch(discardStakingSessionThunk({ sessionKey })).unwrap();

        expect(selectStakingSession(store.getState(), sessionKey)).toBeNull();
    });

    it('gives every adapter call the app inputs: fee info, device, transactions and product info', async () => {
        const { store, adapter } = initStore();

        await planStake(store);
        await runStep(store);

        expect(adapter.composeStep).toHaveBeenCalledWith(
            expect.objectContaining({
                transactions: [],
                productInfo,
                customFee: null,
                stepOptions: {},
                feeInfo: { levels: [{ label: 'normal', feePerUnit: '2.1' }] },
            }),
        );
        expect(adapter.signStep).toHaveBeenCalledWith(expect.objectContaining({ productInfo }));
        expect(deviceCalls.at(-1)).toEqual({
            device: expect.objectContaining({
                path: '1',
                state: { staticSessionId: account.deviceState },
            }),
            chunkify: true,
            callId: expect.any(String),
        });
        expect(adapter.broadcastStep).toHaveBeenCalledWith(
            expect.objectContaining({ isMevProtectionEnabled: true, productInfo }),
        );
    });

    it('shows the placeholder from broadcast and settles the step only when the backend reports it mined', async () => {
        const pendingTransaction = mockStakingPendingTransaction();
        const { store, adapter } = initStore({
            adapter: {
                broadcastStep: mock<StakingProductAdapter['broadcastStep']>(({ step }) =>
                    Promise.resolve({
                        txid: `tx-${step.id}`,
                        pendingTransaction: step.id === 'freeze' ? pendingTransaction : null,
                    }),
                ),
            },
        });

        await planStake(store);
        await runStep(store);

        expect(store.getState().wallet.transactions.transactions[account.key]).toEqual([
            expect.objectContaining({
                ...pendingTransaction,
                txid: 'tx-freeze',
                blockHeight: undefined,
                // The blockchain has not connected, so the fee info gives the height.
                deadline: 21_000_075,
                symbol: account.symbol,
            }),
        ]);
        expect(getStep(store, 'freeze')).toMatchObject({ status: 'awaiting', txid: 'tx-freeze' });

        // The placeholder is pending, so neither the middleware nor the tracker settles on it.
        await settleTracking();

        expect(getStep(store, 'freeze')).toMatchObject({ status: 'awaiting', txid: 'tx-freeze' });

        mine(store, createTransaction());
        await settleTracking();

        expect(getStep(store, 'freeze')).toMatchObject({ status: 'done', txid: 'tx-freeze' });

        // The next step composes on the account as it now stands, with the mined transaction.
        await compose(store);

        expect(adapter.composeStep).toHaveBeenLastCalledWith(
            expect.objectContaining({
                step: expect.objectContaining({ id: 'vote' }),
                transactions: [expect.objectContaining({ txid: 'tx-freeze', blockHeight: 100 })],
            }),
        );
    });

    it('composes the second step with its own options once the first confirmed', async () => {
        const votes = mockStakingVoteAllocation();
        const { store, adapter } = initStore();

        await planStake(store);
        await runStep(store);
        mine(store, createTransaction());
        await settleTracking();

        expect(
            (await store.dispatch(composeStakingStepThunk({ sessionKey, stepOptions: { votes } })))
                .payload,
        ).toEqual(mockComposedStakingStep({ unsignedTx: { step: 'vote' } }));
        expect(adapter.composeStep).toHaveBeenLastCalledWith(
            expect.objectContaining({ stepOptions: { votes } }),
        );
        expect(getStep(store, 'vote')).toMatchObject({
            status: 'composed',
            stepOptions: { votes },
        });

        await sign(store);

        expect(getStep(store, 'vote')).toMatchObject({ status: 'signed', stepOptions: { votes } });
    });

    it('confirms a bumped step on whichever of its transactions mines', async () => {
        const { store } = initStore();

        await planStake(store);
        await runStep(store);

        replace(store, bumpFee, 'tx-freeze-bumped');
        expect(getStep(store, 'freeze')).toMatchObject({
            status: 'awaiting',
            txid: 'tx-freeze',
            replacements: [{ txid: 'tx-freeze-bumped', isCancellation: false }],
        });

        mine(store, createTransaction({ txid: 'tx-freeze-other', blockHeight: undefined }));
        expect(getStep(store, 'freeze')?.status).toBe('awaiting');

        mine(store, createTransaction({ txid: 'tx-freeze-bumped' }));
        await settleTracking();

        expect(getStep(store, 'freeze')).toMatchObject({
            status: 'done',
            txid: 'tx-freeze-bumped',
        });
    });

    it('confirms a bumped step when the original outruns the bump', async () => {
        const { store } = initStore();

        await planStake(store);
        await runStep(store);
        replace(store, bumpFee, 'tx-freeze-bumped');
        mine(store, createTransaction({ txid: 'tx-freeze' }));
        await settleTracking();

        expect(getStep(store, 'freeze')).toMatchObject({ status: 'done', txid: 'tx-freeze' });
    });

    it('fails the step when the chain rejects the transaction, and the session can be discarded', async () => {
        const { store } = initStore();

        await planStake(store);
        await runStep(store);
        mine(store, createTransaction({ type: 'failed' }));
        await settleTracking();

        expect(getStep(store, 'freeze')).toMatchObject({
            status: 'failed',
            error: { kind: 'confirmation-failed', code: null },
        });
        expect(selectStakingCurrentStep(store.getState(), sessionKey)?.id).toBe('freeze');
        expect((await store.dispatch(composeStakingStepThunk({ sessionKey }))).payload).toBe(
            'step-not-ready',
        );

        await store.dispatch(discardStakingSessionThunk({ sessionKey })).unwrap();

        expect(selectStakingSession(store.getState(), sessionKey)).toBeNull();
    });

    it('fails the step once its cancel replacement mines, and confirms it when the original mines instead', async () => {
        const cancelled = initStore();

        await planStake(cancelled.store);
        await runStep(cancelled.store);
        replace(cancelled.store, cancelRbf, 'tx-freeze-cancelled');
        await settleTracking();

        expect(getStep(cancelled.store, 'freeze')).toMatchObject({
            status: 'awaiting',
            replacements: [{ txid: 'tx-freeze-cancelled', isCancellation: true }],
        });

        mine(cancelled.store, createTransaction({ txid: 'tx-freeze-cancelled' }));
        await settleTracking();

        expect(getStep(cancelled.store, 'freeze')).toMatchObject({
            status: 'failed',
            txid: 'tx-freeze-cancelled',
            error: { kind: 'replaced', code: null },
        });

        const outran = initStore();

        await planStake(outran.store);
        await runStep(outran.store);
        replace(outran.store, cancelRbf, 'tx-freeze-cancelled');
        mine(outran.store, createTransaction({ txid: 'tx-freeze' }));
        await settleTracking();

        expect(getStep(outran.store, 'freeze')).toMatchObject({
            status: 'done',
            txid: 'tx-freeze',
        });
    });

    it('returns a declined review to composed and signs again', async () => {
        const { store, adapter, analytics } = initStore();

        await planStake(store);
        await compose(store);
        await sign(store);
        await store.dispatch(cancelStakingStepThunk(reviewed(store))).unwrap();

        expect(getStep(store, 'freeze')).toMatchObject({ status: 'composed', error: null });
        expect(selectStakingReview(store.getState())).toBeNull();
        expect(analytics.report).toHaveBeenCalledWith({
            type: events.transactionCancelEvent.name,
            payload: { txType: 'stake', networkSymbol: 'eth', stage: 'review' },
        });

        await sign(store);

        expect(getStep(store, 'freeze')?.status).toBe('signed');
        expect(adapter.signStep).toHaveBeenCalledTimes(2);
    });

    it('returns a device rejection to composed without a second signature', async () => {
        const { store, adapter, analytics } = initStore({
            adapter: {
                signStep: mock(() =>
                    Promise.reject(new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.cancelled)),
                ),
            },
        });

        await planStake(store);
        await compose(store);

        expect((await store.dispatch(signStakingStepThunk(signParams(store)))).payload).toBe(
            'cancelled',
        );
        expect(getStep(store, 'freeze')).toMatchObject({ status: 'composed', error: null });
        expect(analytics.report).toHaveBeenCalledWith({
            type: events.transactionCancelEvent.name,
            payload: { txType: 'stake', networkSymbol: 'eth', stage: 'signing' },
        });
        expect(adapter.broadcastStep).not.toHaveBeenCalled();
    });

    it('returns an expired signature to composed and broadcasts a fresh one', async () => {
        const { store, adapter } = initStore({
            adapter: {
                composeStep: mock(() =>
                    Promise.resolve(mockComposedStakingStep({ validityMs: SOLANA_VALIDITY_MS })),
                ),
            },
        });

        await planStake(store);
        await compose(store);
        await sign(store);
        jest.setSystemTime(Date.now() + SOLANA_VALIDITY_MS + 1);

        expect((await store.dispatch(broadcastStakingStepThunk(reviewed(store)))).payload).toBe(
            'step-expired',
        );
        expect(getStep(store, 'freeze')).toMatchObject({
            status: 'composed',
            error: { kind: 'expired', code: null },
        });
        expect(adapter.broadcastStep).not.toHaveBeenCalled();

        await sign(store);

        expect(await broadcast(store)).toEqual({ txid: 'tx-freeze' });
        expect(adapter.signStep).toHaveBeenCalledTimes(2);
    });

    it('retries a failed broadcast with the same signature and never signs twice', async () => {
        let pushes = 0;
        const { store, adapter } = initStore({
            adapter: {
                broadcastStep: mock<StakingProductAdapter['broadcastStep']>(({ step }) => {
                    pushes += 1;

                    return pushes === 1
                        ? Promise.reject(new StakingAdapterError('push-timeout'))
                        : Promise.resolve({ txid: `tx-${step.id}`, pendingTransaction: null });
                }),
            },
        });

        await planStake(store);
        await compose(store);
        await sign(store);

        expect((await store.dispatch(broadcastStakingStepThunk(reviewed(store)))).payload).toBe(
            'adapter-failed',
        );
        expect(getStep(store, 'freeze')).toMatchObject({
            status: 'signed',
            signed: { serializedTx: 'signed-freeze', details: null },
            error: { kind: 'broadcast-failed', code: 'push-timeout' },
        });
        expect(selectStakingReview(store.getState())?.step.id).toBe('freeze');
        expect(fetchAndUpdateAccountThunk).toHaveBeenCalledWith({ accountKey: account.key });
        expect((await store.dispatch(planStakingOperationThunk(planParams))).payload).toBe(
            'session-active',
        );

        expect(await broadcast(store)).toEqual({ txid: 'tx-freeze' });
        expect(getStep(store, 'freeze')).toMatchObject({
            status: 'awaiting',
            txid: 'tx-freeze',
            error: null,
        });
        expect(adapter.signStep).toHaveBeenCalledTimes(1);
        expect(adapter.broadcastStep).toHaveBeenLastCalledWith(
            expect.objectContaining({
                signedStep: { serializedTx: 'signed-freeze', details: null },
            }),
        );
    });

    it('returns a failed broadcast to composed only when the user cancels it', async () => {
        const { store } = initStore({
            adapter: {
                broadcastStep: mock(() => Promise.reject(new StakingAdapterError('push-timeout'))),
            },
        });

        await planStake(store);
        await compose(store);
        await sign(store);
        await store.dispatch(broadcastStakingStepThunk(reviewed(store)));
        await store.dispatch(cancelStakingStepThunk(reviewed(store))).unwrap();

        expect(getStep(store, 'freeze')).toMatchObject({ status: 'composed', error: null });
        expect(selectStakingReview(store.getState())).toBeNull();
    });

    it('keeps a step with a malformed broadcast result discardable', async () => {
        const { store } = initStore({
            adapter: {
                broadcastStep: mock<StakingProductAdapter['broadcastStep']>(() =>
                    Promise.resolve(undefined as unknown as StakingBroadcastResult),
                ),
            },
        });

        await planStake(store);
        await compose(store);
        await sign(store);

        expect((await store.dispatch(broadcastStakingStepThunk(reviewed(store)))).payload).toBe(
            'adapter-failed',
        );
        expect(getStep(store, 'freeze')?.status).toBe('signed');

        await store.dispatch(discardStakingSessionThunk({ sessionKey })).unwrap();

        expect(selectStakingSession(store.getState(), sessionKey)).toBeNull();
        expect(await planStake(store)).toBe(sessionKey);
    });

    it('lets an awaiting session be discarded and planned again', async () => {
        const { store } = initStore();

        await planStake(store);
        await runStep(store);
        await store.dispatch(discardStakingSessionThunk({ sessionKey })).unwrap();
        await settleTracking();

        expect(selectStakingSession(store.getState(), sessionKey)).toBeNull();
        expect(await planStake(store)).toBe(sessionKey);
        expect(getStep(store, 'freeze')?.status).toBe('pending');
    });

    it('drops a compose result when the session was planned again meanwhile', async () => {
        let store: Store | null = null;
        const started = initStore({
            adapter: {
                composeStep: mock(async ({ step }) => {
                    await store?.dispatch(planStakingOperationThunk(planParams)).unwrap();

                    return mockComposedStakingStep({ unsignedTx: { step: step.id } });
                }),
            },
        });

        store = started.store;

        await planStake(store);

        expect((await store.dispatch(composeStakingStepThunk({ sessionKey }))).payload).toBe(
            'session-replaced',
        );
        expect(getStep(store, 'freeze')).toMatchObject({ status: 'pending', error: null });
    });

    it('refuses to replace or discard a session while the device is signing', async () => {
        let releaseDevice = () => {};
        const { store } = initStore({
            adapter: {
                signStep: mock<StakingProductAdapter['signStep']>(({ runOnDevice }) =>
                    runOnDevice(
                        () =>
                            new Promise(resolve => {
                                releaseDevice = () =>
                                    resolve({ serializedTx: 'signed-freeze', details: null });
                            }),
                    ),
                ),
            },
        });

        await planStake(store);
        await compose(store);

        const signing = store.dispatch(signStakingStepThunk(signParams(store)));

        await jest.advanceTimersByTimeAsync(0);

        expect(getStep(store, 'freeze')?.status).toBe('signing');
        expect(selectStakingReview(store.getState())?.step.status).toBe('signing');
        expect((await store.dispatch(planStakingOperationThunk(planParams))).payload).toBe(
            'session-active',
        );
        expect((await store.dispatch(discardStakingSessionThunk({ sessionKey }))).payload).toBe(
            'step-in-flight',
        );

        releaseDevice();
        await signing;

        expect(getStep(store, 'freeze')?.status).toBe('signed');
    });

    it('lets a cancelled attempt that was still queued do nothing to the next one', async () => {
        const queue = createQueuedDeviceAccess();
        const { store, adapter, analytics } = initStore({ deviceAccess: queue.deviceAccess });

        await planStake(store);
        await compose(store);

        const queued = store.dispatch(signStakingStepThunk(signParams(store)));

        await jest.advanceTimersByTimeAsync(0);

        expect(getStep(store, 'freeze')?.status).toBe('signing');

        await store.dispatch(cancelStakingStepThunk(reviewed(store))).unwrap();

        expect(getStep(store, 'freeze')).toMatchObject({ status: 'composed', error: null });

        await store.dispatch(signStakingStepThunk(signParams(store, 'high'))).unwrap();

        expect(getStep(store, 'freeze')).toMatchObject({ status: 'signed', feeLevel: 'high' });

        queue.release();

        expect((await queued).payload).toBe('cancelled');
        expect(getStep(store, 'freeze')).toMatchObject({ status: 'signed', feeLevel: 'high' });
        // Both attempts did their backend work; only the newer one reached the device.
        expect(adapter.signStep).toHaveBeenCalledTimes(2);
        expect(deviceCalls).toHaveLength(1);
        expect(analytics.report).toHaveBeenCalledTimes(1);
    });

    it('leaves a broadcasting step alone when a cancelled attempt wakes up late', async () => {
        const queue = createQueuedDeviceAccess();
        let finishBroadcast = () => {};
        const { store, adapter } = initStore({
            deviceAccess: queue.deviceAccess,
            adapter: {
                broadcastStep: mock<StakingProductAdapter['broadcastStep']>(
                    () =>
                        new Promise(resolve => {
                            finishBroadcast = () =>
                                resolve({ txid: 'tx-freeze', pendingTransaction: null });
                        }),
                ),
            },
        });

        await planStake(store);
        await compose(store);

        const queued = store.dispatch(signStakingStepThunk(signParams(store)));

        await jest.advanceTimersByTimeAsync(0);
        await store.dispatch(cancelStakingStepThunk(reviewed(store))).unwrap();
        await sign(store);

        const broadcasting = store.dispatch(broadcastStakingStepThunk(reviewed(store)));

        await jest.advanceTimersByTimeAsync(0);

        expect(getStep(store, 'freeze')?.status).toBe('broadcasting');

        queue.release();

        expect((await queued).payload).toBe('cancelled');
        expect(getStep(store, 'freeze')?.status).toBe('broadcasting');

        finishBroadcast();

        expect((await broadcasting).payload).toEqual({ txid: 'tx-freeze' });
        expect(getStep(store, 'freeze')).toMatchObject({ status: 'awaiting', txid: 'tx-freeze' });
        expect(adapter.broadcastStep).toHaveBeenCalledTimes(1);
    });

    it('keeps the newer custom fee when an older compose lands last', async () => {
        let isSlowQueued = false;
        let releaseSlow = () => {};

        const { store } = initStore({
            adapter: {
                composeStep: mock<StakingProductAdapter['composeStep']>(({ customFee }) => {
                    const result = mockComposedStakingStep({
                        unsignedTx: { fee: customFee?.feePerUnit },
                    });

                    if (isSlowQueued) return Promise.resolve(result);

                    isSlowQueued = true;

                    return new Promise(resolve => {
                        releaseSlow = () => resolve(result);
                    });
                }),
            },
        });

        await planStake(store);

        const slow = store.dispatch(
            composeStakingStepThunk({ sessionKey, customFee: { feePerUnit: '10' } }),
        );

        await jest.advanceTimersByTimeAsync(0);
        await store
            .dispatch(composeStakingStepThunk({ sessionKey, customFee: { feePerUnit: '20' } }))
            .unwrap();

        expect(getStep(store, 'freeze')).toMatchObject({
            status: 'composed',
            composed: { unsignedTx: { fee: '20' } },
        });

        releaseSlow();

        expect((await slow).payload).toBe('attempt-superseded');
        expect(getStep(store, 'freeze')).toMatchObject({ composed: { unsignedTx: { fee: '20' } } });
    });

    it('cancels the newer attempt on the device after an older one finishes late', async () => {
        const connectCancel = mock<PrivilegedConnect['cancel']>(() => {});
        const rejectSigning: (() => void)[] = [];
        const { store, adapter } = initStore({
            deviceAccess: createStakingDeviceAccess({
                getTrezorConnect: () => ({ cancel: connectCancel }) as unknown as PrivilegedConnect,
                runStakingDeviceCall: callback => callback(),
            }),
            adapter: {
                signStep: mock<StakingProductAdapter['signStep']>(({ runOnDevice }) =>
                    runOnDevice(
                        () =>
                            new Promise((_resolve, reject) => {
                                rejectSigning.push(() =>
                                    reject(
                                        new StakingAdapterError(
                                            STAKING_SIGNING_ERROR_CODES.cancelled,
                                        ),
                                    ),
                                );
                            }),
                    ),
                ),
            },
        });

        await planStake(store);
        await compose(store);

        const older = store.dispatch(signStakingStepThunk(signParams(store)));

        await jest.advanceTimersByTimeAsync(0);
        await store.dispatch(cancelStakingStepThunk(reviewed(store))).unwrap();

        const newer = store.dispatch(signStakingStepThunk(signParams(store)));

        await jest.advanceTimersByTimeAsync(0);
        rejectSigning[0]?.();

        expect((await older).payload).toBe('cancelled');
        expect(getStep(store, 'freeze')?.status).toBe('signing');

        await store.dispatch(cancelStakingStepThunk(reviewed(store))).unwrap();
        rejectSigning[1]?.();

        expect((await newer).payload).toBe('cancelled');
        expect(connectCancel).toHaveBeenCalledTimes(2);
        expect(adapter.signStep).toHaveBeenCalledTimes(2);
        expect(getStep(store, 'freeze')).toMatchObject({ status: 'composed', error: null });
    });

    it('signs every step through the injected device access', async () => {
        const deviceAccess = mockStakingDeviceAccess();
        const { store } = initStore({ deviceAccess });

        await planStake(store);
        await runStep(store);
        mine(store, createTransaction());
        await settleTracking();
        await runStep(store);

        expect(deviceAccess.run).toHaveBeenCalledTimes(2);
        expect(deviceAccess.cancel).not.toHaveBeenCalled();
    });
});
