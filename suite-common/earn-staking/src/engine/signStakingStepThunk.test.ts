import {
    type Middleware,
    type UnknownAction,
    combineReducers,
    createAction,
} from '@reduxjs/toolkit';

import { type AnalyticsSharedEvents, events } from '@suite-common/analytics';
import { type DeviceReducerState, deviceInitialState } from '@suite-common/device';
import {
    type ComposedStakingStep,
    STAKING_SIGNING_ERROR_CODES,
    type SignedStakingStep,
    StakingAdapterError,
    type StakingDeviceCall,
    type StakingFeeLevelLabel,
    type StakingProductAdapter,
} from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockSignedStakingStep,
    mockStakingErrorFeeLevel,
    mockStakingFeeLevels,
    mockStakingFinalFeeLevel,
    mockStakingProductAdapter,
    mockStakingProductDescriptor,
} from '@suite-common/earn-staking-common/mocks';
import { geolocationActions, geolocationReducer } from '@suite-common/geolocation';
import { Feature } from '@suite-common/message-system';
import { mockMessageSystemStateWithFeatureFlags } from '@suite-common/message-system/mocks';
import type { TrezorDevice } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    type WalletSettingsState,
    blockchainInitialState,
    fetchAndUpdateAccountThunk,
    initialWalletSettingsState,
    stellarContractTokensInitialState,
    transactionsInitialState,
} from '@suite-common/wallet-core';
import { type Account, AddressDisplayOptions } from '@suite-common/wallet-types';
import { mockGetTradedAccountKeys, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import { mock } from '@trezor/dependency-injection';
import type { WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type SignStakingStepThunkDeps,
    type SignStakingStepThunkState,
    signStakingStepThunk,
} from './signStakingStepThunk';
import {
    MOCK_STAKING_DEVICE_CALL_ID,
    mockStakingDeviceAccess,
    mockStakingDeviceAccessRun,
    mockStakingProductRepository,
    mockStakingQueryClient,
    mockStakingServices,
    mockStakingSession,
    mockStakingState,
} from '../../mocks';
import type { StakingDeviceAccess } from '../createStakingDeviceAccess';
import { stakingActions, stakingReducer } from '../state/stakingReducer';
import { selectStakingSession } from '../state/stakingSessionSelectors';

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    fetchAndUpdateAccountThunk: jest.fn(() => () => Promise.resolve()),
}));

const attemptId = 'attempt-1';
const eth = mockStakingProductDescriptor();
// Enough for every mocked quote, so only a test that drops it meets the balance check.
const account = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    balance: '10000000000000000000',
    availableBalance: '10000000000000000000',
});
const session = mockStakingSession({ accountKey: account.key });
const { key: sessionKey } = session;
const stake = { sessionKey, stepId: 'stake' };
const composed = mockComposedStakingStep();
const signed = mockSignedStakingStep();
// Connected and available, as a device that can sign is.
const usableDevice = { connected: true, available: true };
const selectedDevice = mockSuiteDevice({
    ...usableDevice,
    path: '1',
    instance: 1,
    state: { staticSessionId: account.deviceState },
});
const otherWalletDevice = mockSuiteDevice({
    ...usableDevice,
    path: '1',
    instance: 2,
    state: { staticSessionId: 'other-wallet@device_id:1' },
});
// The account's wallet, remembered while its device is not connected.
const disconnectedDevice = mockSuiteDevice({
    path: '1',
    instance: 1,
    state: { staticSessionId: account.deviceState },
    connected: false,
    available: false,
});
// What changes while a signing waits for the device slot on mobile.
const accountsChanged = createAction<Account[]>('test/accountsChanged');
const deviceChanged = createAction<TrezorDevice | undefined>('test/deviceChanged');
const addressDisplayChanged = createAction<WalletSettingsState['addressDisplayType']>(
    'test/addressDisplayChanged',
);
// What a broadcast elsewhere adds while the kit waits on the backend.
const transactionsChanged = createAction<WalletAccountTransaction[]>('test/transactionsChanged');
const pendingTransaction: WalletAccountTransaction = {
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
const cancelledPayload = {
    type: events.transactionCancelEvent.name,
    payload: { txType: 'stake', networkSymbol: 'eth', stage: 'signing' },
};

type InitStoreParams = {
    signStep?: StakingProductAdapter['signStep'];
    deviceAccess?: StakingDeviceAccess;
    composedStep?: ComposedStakingStep | null;
    middleware?: Middleware[];
    device?: TrezorDevice | null;
    addressDisplayType?: WalletSettingsState['addressDisplayType'];
};

// The kit's Connect call, run once the engine opens the device slot.
type DeviceCallMock = (deviceCall: StakingDeviceCall) => Promise<SignedStakingStep>;

const initStore = ({
    signStep,
    deviceAccess = mockStakingDeviceAccess(),
    composedStep = composed,
    middleware = [],
    device = selectedDevice,
    addressDisplayType = AddressDisplayOptions.CHUNKED,
}: InitStoreParams = {}) => {
    const onDevice = mock<DeviceCallMock>(() => Promise.resolve(signed));
    const adapter = mockStakingProductAdapter({
        descriptor: eth,
        // As a kit signs: its backend work first, then the device call through the engine.
        signStep: signStep ?? mock(({ runOnDevice }) => runOnDevice(onDevice)),
    });
    const analytics = mockAnalytics<AnalyticsSharedEvents>();
    const started = mockStakingState({ descriptors: [eth], sessions: [session] });
    const deviceState: DeviceReducerState = {
        ...deviceInitialState,
        selectedDevice: device ?? undefined,
    };
    const settings: WalletSettingsState = { ...initialWalletSettingsState, addressDisplayType };
    const root = createTestCompositionRoot<SignStakingStepThunkDeps, SignStakingStepThunkState>({
        services: () => ({
            staking: mockStakingServices({
                stakingProductRepository: mockStakingProductRepository({
                    get: mock(() => adapter),
                }),
                deviceAccess,
            }),
            analytics,
            getTradedAccountKeys: mockGetTradedAccountKeys(),
            queryClient: mockStakingQueryClient(),
        }),
        middleware,
        reducer: {
            geolocation: geolocationReducer,
            messageSystem: (
                state = mockMessageSystemStateWithFeatureFlags(
                    { [Feature.regions.presenceRestriction]: true },
                    { [Feature.regions.presenceRestriction]: { countries: ['GB'] } },
                ),
            ) => state,
            earn: combineReducers({ staking: stakingReducer }),
            wallet: combineReducers({
                accounts: (state = [account], action: UnknownAction) =>
                    accountsChanged.match(action) ? action.payload : state,
                transactions: (state = transactionsInitialState, action: UnknownAction) =>
                    transactionsChanged.match(action)
                        ? { ...state, transactions: { [account.key]: action.payload } }
                        : state,
                settings: (state = settings, action: UnknownAction) =>
                    addressDisplayChanged.match(action)
                        ? { ...state, addressDisplayType: action.payload }
                        : state,
                blockchain: (state = blockchainInitialState) => state,
                stellarContractTokens: (state = stellarContractTokensInitialState) => state,
            }),
            device: (state = deviceState, action: UnknownAction) =>
                deviceChanged.match(action) ? { ...state, selectedDevice: action.payload } : state,
            notifications: (state = []) => state,
            tokenDefinitions: (state = {}) => state,
        },
        preloadedState: {
            earn: {
                staking:
                    composedStep === null
                        ? started
                        : stakingReducer(
                              started,
                              stakingActions.stepComposed({
                                  ...stake,
                                  attemptId,
                                  composed: composedStep,
                              }),
                          ),
            },
        },
    });

    return { store: root.services.store, adapter, analytics, onDevice };
};

type Store = ReturnType<typeof initStore>['store'];

const getStep = (store: Store) => selectStakingSession(store.getState(), sessionKey)?.steps[0];

const cancelCurrentAttempt = (store: Store | null) => {
    const step = store === null ? undefined : getStep(store);

    if (store !== null && step?.status === 'signing') {
        store.dispatch(stakingActions.stepCancelled({ ...stake, attemptId: step.attemptId }));
    }
};

// The quote the preloaded state composed, as the hook offers it.
const quote = { sessionId: session.id, stepId: 'stake', quoteId: attemptId };

const sign = (store: Store, feeLevel: StakingFeeLevelLabel = 'normal') =>
    store.dispatch(signStakingStepThunk({ sessionKey, feeLevel, ...quote }));

describe('signStakingStepThunk', () => {
    beforeEach(() => {
        jest.spyOn(console, 'warn').mockImplementation(() => {});
        jest.mocked(fetchAndUpdateAccountThunk).mockClear();
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('refuses a new stake when the region changes while waiting for the device', async () => {
        let store: Store | null = null;
        const deviceAccess = mockStakingDeviceAccess({
            run: mockStakingDeviceAccessRun((_attemptId, callback) => {
                store?.dispatch(geolocationActions.setCountryCode('GB'));

                return callback(MOCK_STAKING_DEVICE_CALL_ID);
            }),
        });
        const started = initStore({ deviceAccess });

        store = started.store;

        expect((await sign(store)).payload).toBe('operation-not-available');
        expect(started.onDevice).not.toHaveBeenCalled();
        expect(getStep(store)?.status).toBe('composed');
    });

    it('signs the composed step, its device call inside the device access, and stores the signature', async () => {
        const { store, adapter, analytics, onDevice } = initStore();
        const result = await sign(store);

        expect(signStakingStepThunk.fulfilled.match(result)).toBe(true);
        expect(result.payload).toBe(signed);
        expect(store.getState().earn.staking.sessions[sessionKey]?.id).toBe(session.id);
        expect(getStep(store)).toMatchObject({
            status: 'signed',
            feeLevel: 'normal',
            signingStartedAt: expect.any(Number),
            expiresAt: null,
            signed,
            error: null,
        });
        expect(adapter.signStep).toHaveBeenCalledWith({
            account,
            plan: session.plan,
            step: session.plan.steps[0],
            transactions: [],
            productInfo: null,
            composedStep: composed,
            feeLevel: 'normal',
            reportDetails: expect.any(Function),
            getAccount: expect.any(Function),
            getTransactions: expect.any(Function),
            runOnDevice: expect.any(Function),
        });
        expect(onDevice).toHaveBeenCalledWith({
            device: {
                path: '1',
                instance: 1,
                state: { staticSessionId: account.deviceState },
                useEmptyPassphrase: true,
            },
            chunkify: true,
            callId: MOCK_STAKING_DEVICE_CALL_ID,
        });
        expect(analytics.report).not.toHaveBeenCalled();
    });

    it('stores the payload the kit keeps from its signature for its own broadcast', async () => {
        const signedWithPayload = mockSignedStakingStep({ signedPayload: { fee: '175049' } });
        const { store } = initStore({
            signStep: mock<StakingProductAdapter['signStep']>(() =>
                Promise.resolve(signedWithPayload),
            ),
        });

        await sign(store);

        expect(getStep(store)).toMatchObject({ status: 'signed', signed: signedWithPayload });
    });

    it('shows the details the kit reports before the device prompt, while it signs', async () => {
        let store: Store | null = null;
        let detailsWhileSigning: unknown = null;
        const started = initStore({
            signStep: mock<StakingProductAdapter['signStep']>(({ reportDetails }) => {
                reportDetails({ kind: 'ethereum', nonce: '12' });
                detailsWhileSigning = store === null ? null : getStep(store);

                return Promise.resolve(signed);
            }),
        });

        store = started.store;
        await sign(store);

        expect(detailsWhileSigning).toMatchObject({
            status: 'signing',
            details: { kind: 'ethereum', nonce: '12' },
        });
        expect(getStep(store)).toMatchObject({
            status: 'signed',
            details: { kind: 'ethereum', nonce: '12' },
        });
    });

    it('ignores signing details that do not fit the contract', async () => {
        let store: Store | null = null;
        let detailsWhileSigning: unknown;
        const started = initStore({
            signStep: mock<StakingProductAdapter['signStep']>(({ reportDetails }) => {
                reportDetails({ kind: 'ethereum', nonce: '0x0c' });
                detailsWhileSigning = store === null ? undefined : getStep(store);

                return Promise.resolve(signed);
            }),
        });

        store = started.store;
        await sign(store);

        expect(detailsWhileSigning).toMatchObject({ status: 'signing', details: null });
    });

    it('refuses to sign a session other than the one it was given', async () => {
        const { store, adapter } = initStore();

        const result = await store.dispatch(
            signStakingStepThunk({
                sessionKey,
                feeLevel: 'normal',
                ...quote,
                sessionId: 'session-old',
            }),
        );

        expect(result.payload).toBe('session-replaced');
        expect(adapter.signStep).not.toHaveBeenCalled();
        expect(getStep(store)?.status).toBe('composed');
    });

    it.each([
        { name: 'another step', offered: { stepId: 'vote' } },
        { name: 'an older quote', offered: { quoteId: 'attempt-0' } },
    ])('refuses to sign $name than the one it was offered', async ({ offered }) => {
        const { store, adapter } = initStore();

        const result = await store.dispatch(
            signStakingStepThunk({ sessionKey, feeLevel: 'normal', ...quote, ...offered }),
        );

        expect(result.payload).toBe('attempt-superseded');
        expect(adapter.signStep).not.toHaveBeenCalled();
        expect(getStep(store)?.status).toBe('composed');
    });

    it('returns the signing attempt as the step recorded it', async () => {
        const { store } = initStore();

        const result = await sign(store);

        expect(result.meta).toMatchObject({
            attempt: { sessionId: session.id, stepId: 'stake', attemptId: result.meta.requestId },
        });
        expect(getStep(store)).toMatchObject({
            status: 'signed',
            attemptId: result.meta.requestId,
        });
    });

    it('passes chunkify from the address display setting', async () => {
        const { store, onDevice } = initStore({
            addressDisplayType: AddressDisplayOptions.ORIGINAL,
        });

        await sign(store);

        expect(onDevice).toHaveBeenCalledWith(expect.objectContaining({ chunkify: false }));
    });

    it.each([
        { name: 'no device is selected', device: null, rejection: 'device-not-selected' },
        {
            name: 'the selected device is not acquired',
            device: mockSuiteDevice({ type: 'unacquired' }),
            rejection: 'device-not-selected',
        },
        {
            name: 'the wallet is remembered but its device is not connected',
            device: disconnectedDevice,
            rejection: 'device-disconnected',
        },
    ])('rejects before the step changes when $name', async ({ device, rejection }) => {
        const { store, adapter } = initStore({ device });
        const result = await sign(store);

        expect(result.payload).toBe(rejection);
        expect(adapter.signStep).not.toHaveBeenCalled();
        expect(getStep(store)?.status).toBe('composed');
    });

    it.each([
        { name: 'holds another wallet', device: otherWalletDevice },
        {
            name: 'has no session',
            device: mockSuiteDevice({ ...usableDevice, path: '1', state: undefined }),
        },
    ])('rejects before the step changes when the selected device $name', async ({ device }) => {
        const { store, adapter } = initStore({ device });
        const result = await sign(store);

        expect(result.payload).toBe('device-mismatch');
        expect(adapter.signStep).not.toHaveBeenCalled();
        expect(getStep(store)?.status).toBe('composed');
    });

    it('signs with the device and chunkify as they are when the slot opens', async () => {
        // The same wallet, reconnected on another path.
        const reacquiredDevice = mockSuiteDevice({
            ...usableDevice,
            path: '2',
            instance: 1,
            state: { staticSessionId: account.deviceState },
        });
        let store: Store | null = null;
        const deviceAccess = mockStakingDeviceAccess({
            run: mockStakingDeviceAccessRun((_attemptId, callback) => {
                store?.dispatch(deviceChanged(reacquiredDevice));
                store?.dispatch(addressDisplayChanged(AddressDisplayOptions.ORIGINAL));

                return callback(MOCK_STAKING_DEVICE_CALL_ID);
            }),
        });
        const started = initStore({ deviceAccess });

        store = started.store;

        await sign(store);

        expect(started.onDevice).toHaveBeenCalledWith(
            expect.objectContaining({
                device: expect.objectContaining({ path: '2' }),
                chunkify: false,
            }),
        );
    });

    it.each([
        {
            name: 'no device is selected',
            change: () => deviceChanged(undefined),
            rejection: 'device-not-selected',
        },
        {
            name: 'the device is disconnected',
            change: () => deviceChanged(disconnectedDevice),
            rejection: 'device-disconnected',
        },
        {
            name: 'another wallet is selected',
            change: () => deviceChanged(otherWalletDevice),
            rejection: 'device-mismatch',
        },
    ])(
        'returns the step to composed, as before the queue, when $name once the slot opens',
        async ({ change, rejection }) => {
            let store: Store | null = null;
            const deviceAccess = mockStakingDeviceAccess({
                run: mockStakingDeviceAccessRun((_attemptId, callback) => {
                    store?.dispatch(change());

                    return callback(MOCK_STAKING_DEVICE_CALL_ID);
                }),
            });
            const started = initStore({ deviceAccess });

            store = started.store;

            const result = await sign(store);

            expect(result.payload).toBe(rejection);
            expect(started.onDevice).not.toHaveBeenCalled();
            expect(getStep(store)).toMatchObject({ status: 'composed', error: null });
            expect(started.analytics.report).not.toHaveBeenCalled();
        },
    );

    it('runs the device call through the device access, the backend work before it outside', async () => {
        const deviceAccess = mockStakingDeviceAccess();
        let deviceRunsDuringBackendWork: number | null = null;
        const { store, onDevice } = initStore({
            deviceAccess,
            signStep: mock<StakingProductAdapter['signStep']>(({ runOnDevice }) => {
                deviceRunsDuringBackendWork = jest.mocked(deviceAccess.run).mock.calls.length;

                return runOnDevice(onDevice);
            }),
        });

        const result = await sign(store);

        expect(deviceRunsDuringBackendWork).toBe(0);
        expect(deviceAccess.run).toHaveBeenCalledTimes(1);
        expect(deviceAccess.run).toHaveBeenCalledWith(result.meta.requestId, expect.any(Function));
        expect(onDevice).toHaveBeenCalledTimes(1);
    });

    it('stamps the deadline from the validity window', async () => {
        const { store } = initStore({
            composedStep: mockComposedStakingStep({ validityMs: 24_000 }),
        });

        await sign(store);

        const step = getStep(store);

        if (step?.status !== 'signed') throw new Error('Expected a signed step');

        expect(step.expiresAt).toBe(step.signingStartedAt + 24_000);
    });

    it('prompts nothing once the validity window closed while the device slot was held', async () => {
        const now = jest.spyOn(Date, 'now').mockReturnValue(1_000);
        const deviceAccess = mockStakingDeviceAccess({
            run: mockStakingDeviceAccessRun((_attemptId, callback) => {
                now.mockReturnValue(1_000 + 24_000);

                return callback(MOCK_STAKING_DEVICE_CALL_ID);
            }),
        });
        const { store, onDevice } = initStore({
            deviceAccess,
            composedStep: mockComposedStakingStep({ validityMs: 24_000 }),
        });

        const result = await sign(store);

        expect(result.payload).toBe('step-expired');
        expect(onDevice).not.toHaveBeenCalled();
        expect(getStep(store)).toMatchObject({
            status: 'composed',
            error: { kind: 'expired', code: null },
        });
    });

    it('drops a signature the device returns after the validity window closed', async () => {
        const now = jest.spyOn(Date, 'now').mockReturnValue(1_000);
        const { store, onDevice } = initStore({
            composedStep: mockComposedStakingStep({ validityMs: 24_000 }),
        });

        onDevice.mockImplementation(() => {
            now.mockReturnValue(1_000 + 24_000);

            return Promise.resolve(signed);
        });

        const result = await sign(store);

        expect(result.payload).toBe('step-expired');
        expect(onDevice).toHaveBeenCalledTimes(1);
        expect(getStep(store)).toMatchObject({
            status: 'composed',
            error: { kind: 'expired', code: null },
        });
    });

    it('rejects when the signing dispatch was refused, without a device call', async () => {
        const dropSigning: Middleware = () => next => action =>
            stakingActions.stepSigning.match(action) ? action : next(action);
        const started = initStore({ middleware: [dropSigning] });

        const result = await sign(started.store);

        expect(result.payload).toBe('step-not-ready');
        expect(started.adapter.signStep).not.toHaveBeenCalled();
        expect(getStep(started.store)?.status).toBe('composed');
    });

    it('rejects a step that is not composed', async () => {
        const { store, adapter } = initStore({ composedStep: null });
        const result = await sign(store);

        expect(result.payload).toBe('step-not-ready');
        expect(adapter.signStep).not.toHaveBeenCalled();
        expect(getStep(store)?.status).toBe('pending');
    });

    it('rejects a fee level that is missing or not final', async () => {
        const { low: _low, ...feeLevels } = mockStakingFeeLevels({
            custom: mockStakingErrorFeeLevel(),
        });
        const { store, adapter } = initStore({
            composedStep: mockComposedStakingStep({ feeLevels }),
        });

        expect((await sign(store, 'low')).payload).toBe('step-not-ready');
        expect((await sign(store, 'custom')).payload).toBe('step-not-ready');
        expect(adapter.signStep).not.toHaveBeenCalled();
        expect(getStep(store)?.status).toBe('composed');
    });

    it('resets the step and reports when the device or the app cancels', async () => {
        const { store, analytics } = initStore({
            signStep: mock(() =>
                Promise.reject(new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.cancelled)),
            ),
        });
        const result = await sign(store);

        expect(result.payload).toBe('cancelled');
        expect(getStep(store)).toMatchObject({ status: 'composed', composed, error: null });
        expect(analytics.report).toHaveBeenCalledWith(cancelledPayload);
    });

    it('resets the step with expired on the validity timeout', async () => {
        const { store, analytics } = initStore({
            signStep: mock(() =>
                Promise.reject(new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.expired)),
            ),
        });
        const result = await sign(store);

        expect(result.payload).toBe('step-expired');
        expect(getStep(store)).toMatchObject({
            status: 'composed',
            error: { kind: 'expired', code: null },
        });
        expect(analytics.report).not.toHaveBeenCalled();
    });

    it('resets the step with the failure code otherwise', async () => {
        const { store } = initStore({
            signStep: mock(() => Promise.reject(new StakingAdapterError('Failure_DataError'))),
        });
        const result = await sign(store);

        expect(result.payload).toBe('adapter-failed');
        expect(getStep(store)).toMatchObject({
            status: 'composed',
            error: { kind: 'sign-failed', code: 'Failure_DataError' },
        });
        expect(console.warn).toHaveBeenCalledWith(
            'Staking step stake sign failed: Failure_DataError',
        );
        expect(fetchAndUpdateAccountThunk).not.toHaveBeenCalled();
    });

    it('drops a composed step the chain moved away from and refreshes the account', async () => {
        const { store } = initStore({
            signStep: mock(() =>
                Promise.reject(
                    new StakingAdapterError('composed-step-stale', { isAccountStale: true }),
                ),
            ),
        });
        const result = await sign(store);

        expect(result.payload).toBe('adapter-failed');
        // Pending, without the composed data: it cannot be signed again before it is composed anew.
        expect(getStep(store)).toEqual({
            id: 'stake',
            kind: 'stake',
            awaitConfirmation: expect.any(Boolean),
            review: expect.any(String),
            status: 'pending',
            composeAttemptId: null,
            stepOptions: {},
            error: { kind: 'sign-failed', code: 'composed-step-stale', isAccountStale: true },
        });
        expect(fetchAndUpdateAccountThunk).toHaveBeenCalledWith({
            accountKey: account.key,
            forceFullRefresh: true,
        });
    });

    it('composes the step again when the balance no longer covers the quote once the slot opens', async () => {
        let store: Store | null = null;
        const deviceAccess = mockStakingDeviceAccess({
            run: mockStakingDeviceAccessRun((_attemptId, callback) => {
                store?.dispatch(accountsChanged([{ ...account, availableBalance: '0' }]));

                return callback(MOCK_STAKING_DEVICE_CALL_ID);
            }),
        });
        const started = initStore({ deviceAccess });

        store = started.store;

        const result = await sign(store);

        expect(result.payload).toBe('adapter-failed');
        expect(started.onDevice).not.toHaveBeenCalled();
        expect(getStep(store)).toMatchObject({
            status: 'pending',
            composeAttemptId: null,
            error: { kind: 'sign-failed', code: STAKING_SIGNING_ERROR_CODES.insufficientBalance },
        });
        expect(fetchAndUpdateAccountThunk).toHaveBeenCalledWith({
            accountKey: account.key,
            forceFullRefresh: true,
        });
    });

    it('signs when the balance dropped while the slot was busy but still covers the quote', async () => {
        let store: Store | null = null;
        const deviceAccess = mockStakingDeviceAccess({
            run: mockStakingDeviceAccessRun((_attemptId, callback) => {
                // Exactly the total the normal level spends.
                store?.dispatch(
                    accountsChanged([
                        {
                            ...account,
                            availableBalance: mockStakingFinalFeeLevel().totalSpent,
                        },
                    ]),
                );

                return callback(MOCK_STAKING_DEVICE_CALL_ID);
            }),
        });
        const started = initStore({ deviceAccess });

        store = started.store;

        await sign(store);

        expect(started.onDevice).toHaveBeenCalledTimes(1);
        expect(getStep(store)?.status).toBe('signed');
    });

    it('treats a step reset before the device slot opens as cancelled', async () => {
        let store: Store | null = null;
        const deviceAccess = mockStakingDeviceAccess({
            run: mockStakingDeviceAccessRun((_attemptId, callback) => {
                cancelCurrentAttempt(store);

                return callback(MOCK_STAKING_DEVICE_CALL_ID);
            }),
        });
        const started = initStore({ deviceAccess });

        store = started.store;

        const result = await sign(store);

        expect(result.payload).toBe('cancelled');
        expect(started.onDevice).not.toHaveBeenCalled();
        expect(getStep(store)?.status).toBe('composed');
        expect(started.analytics.report).toHaveBeenCalledWith(cancelledPayload);
    });

    it('drops a signature that arrives after a cancel', async () => {
        let store: Store | null = null;
        const started = initStore({
            signStep: mock(() => {
                cancelCurrentAttempt(store);

                return Promise.resolve(signed);
            }),
        });

        store = started.store;

        const result = await sign(store);

        expect(result.payload).toBe('cancelled');
        expect(getStep(store)).toMatchObject({ status: 'composed', error: null });
        expect(started.analytics.report).toHaveBeenCalledWith(cancelledPayload);
    });

    it('refuses the device call of an attempt cancelled during the backend work', async () => {
        let store: Store | null = null;
        const onDevice = mock<DeviceCallMock>(() => Promise.resolve(signed));
        const started = initStore({
            signStep: mock<StakingProductAdapter['signStep']>(({ runOnDevice }) => {
                cancelCurrentAttempt(store);

                return runOnDevice(onDevice);
            }),
        });

        store = started.store;

        const result = await sign(store);

        expect(onDevice).not.toHaveBeenCalled();
        expect(result.payload).toBe('cancelled');
        expect(getStep(store)).toMatchObject({ status: 'composed', error: null });
        expect(started.analytics.report).toHaveBeenCalledWith(cancelledPayload);
    });

    it('gives the kit the account and the transactions as they are when it asks, after its own awaits', async () => {
        let store: Store | null = null;
        let whenSigningStarted: { balance: string; transactions: readonly unknown[] } | null = null;
        let whenAsked: { balance: string; transactions: readonly unknown[] } | null = null;
        const started = initStore({
            signStep: mock<StakingProductAdapter['signStep']>(
                ({ account: startAccount, transactions, getAccount, getTransactions }) => {
                    whenSigningStarted = { balance: startAccount.balance, transactions };
                    store?.dispatch(accountsChanged([{ ...account, balance: '1' }]));
                    store?.dispatch(transactionsChanged([pendingTransaction]));
                    whenAsked = { balance: getAccount().balance, transactions: getTransactions() };

                    return Promise.resolve(signed);
                },
            ),
        });

        store = started.store;

        await sign(store);

        expect(whenSigningStarted).toEqual({ balance: account.balance, transactions: [] });
        expect(whenAsked).toEqual({ balance: '1', transactions: [pendingTransaction] });
    });
});
