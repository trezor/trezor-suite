import { type UnknownAction, combineReducers } from '@reduxjs/toolkit';

import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { deviceInitialState } from '@suite-common/device';
import {
    type BroadcastStakingStepThunkDeps,
    type BroadcastStakingStepThunkState,
    type SignStakingStepThunkState,
    type StakingMiddlewareDeps,
    broadcastStakingStepThunk,
    composeStakingStepThunk,
    createStakingCompositionRoot,
    getStakingSessionKey,
    planStakingOperationThunk,
    prepareStakingMiddleware,
    selectStakingSession,
    signStakingStepThunk,
    stakingReducer,
} from '@suite-common/earn-staking';
import {
    MOCK_STAKING_DEVICE_CALL_ID,
    mockStakingDeviceAccess,
    mockStakingQueryClient,
} from '@suite-common/earn-staking/mocks';
import { type StakingProductId, stakingAmountSchema } from '@suite-common/earn-staking-common';
import { mockStakingErrorReporter } from '@suite-common/earn-staking-common/mocks';
// eslint-disable-next-line @typescript-eslint/no-restricted-imports -- this oracle runs the real products beside the real engine, which only the app package may import together
import {
    type StakingProductsBlockchainMethod,
    type StakingProductsCompositionRootDeps,
    type StakingProductsConnectMethod,
    createStakingProductsCompositionRoot,
    stakingProviders,
} from '@suite-common/earn-staking-products';
import { geolocationReducer } from '@suite-common/geolocation';
import { messageSystemInitialState } from '@suite-common/message-system';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot, testMocks } from '@suite-common/test-utils';
import {
    blockchainInitialState,
    fetchAndUpdateAccountThunk,
    initialWalletSettingsState,
    stellarContractTokensInitialState,
    transactionsActions,
    transactionsInitialState,
} from '@suite-common/wallet-core';
import type { FeesState, WalletSettings } from '@suite-common/wallet-types';
import {
    MOCK_ETHEREUM_STAKING_GOLDEN_AMOUNTS,
    MOCK_ETHEREUM_STAKING_GOLDEN_DEVICE,
    MOCK_ETHEREUM_STAKING_GOLDEN_FEE_INFO,
    MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES,
    MOCK_ETHEREUM_STAKING_GOLDEN_SCENARIOS,
    MOCK_ETHEREUM_STAKING_GOLDEN_SETTINGS,
    createEthereumStakingGoldenRecorder,
    mockEthereumStakingAccount,
    mockEthereumStakingGoldenPayloads,
    mockGetTradedAccountKeys,
} from '@suite-common/wallet-types/mocks';
import type { GetTrezorBlockchain } from '@trezor/blockchain-core';
import type { GetTrezorConnect } from '@trezor/connect';
import { mock } from '@trezor/dependency-injection';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';
import { err, ok } from '@trezor/type-utils';
import { BigNumber } from '@trezor/utils';

// Legacy passed no call id; the engine's is checked apart.
const withoutCallId = (params: unknown) => {
    if (typeof params !== 'object' || params === null) return params;

    const { callId: _callId, ...rest } = params as Record<string, unknown>;

    return rest;
};

// The write side of the Ethereum pooled product driven by the real engine on the desktop root:
// the plan, compose, sign and broadcast thunks on the golden stake scenario, with the device and
// the backend scripted as the recordings were. The account refresh after the broadcast is kept
// out, as the engine suite keeps it out.
jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    fetchAndUpdateAccountThunk: jest.fn(() => () => Promise.resolve()),
}));

type State = BroadcastStakingStepThunkState & SignStakingStepThunkState;
type Extra = BroadcastStakingStepThunkDeps & StakingMiddlewareDeps;
type StakingBlockchain = ReturnType<GetTrezorBlockchain<StakingProductsBlockchainMethod>>;
type StakingConnect = ReturnType<GetTrezorConnect<StakingProductsConnectMethod>>;

// A method no Ethereum operation reaches; typed as returning never, so it fits any signature.
const notExpected = (method: string) => (): never => {
    throw new Error(`Method ${method} was not expected to be called`);
};

const ethSymbol = asNetworkSymbol('eth');
const account = mockEthereumStakingAccount(MOCK_ETHEREUM_STAKING_GOLDEN_SCENARIOS.stake);
const selectedDevice = mockSuiteDevice({
    ...MOCK_ETHEREUM_STAKING_GOLDEN_DEVICE,
    connected: true,
    available: true,
});

// The reducer holds the raw levels in wei; the engine converts them to the gwei the kit prices.
const toWei = (gwei: string) => new BigNumber(gwei).shiftedBy(9).toFixed();

const toRawFeeLevel = (level: (typeof MOCK_ETHEREUM_STAKING_GOLDEN_FEE_INFO.levels)[number]) => ({
    ...level,
    feePerUnit: toWei(level.feePerUnit),
    ...(level.maxFeePerGas === undefined ? {} : { maxFeePerGas: toWei(level.maxFeePerGas) }),
    ...(level.maxPriorityFeePerGas === undefined
        ? {}
        : { maxPriorityFeePerGas: toWei(level.maxPriorityFeePerGas) }),
});

const feesState: FeesState = {
    [ethSymbol]: {
        status: 'loaded',
        data: {
            ...MOCK_ETHEREUM_STAKING_GOLDEN_FEE_INFO,
            levels: MOCK_ETHEREUM_STAKING_GOLDEN_FEE_INFO.levels.map(toRawFeeLevel),
        },
    },
};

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

const createStore = (fees: FeesState = feesState) => {
    const recorder = createEthereumStakingGoldenRecorder();
    const blockchain = {
        estimateFee: mock<StakingBlockchain['estimateFee']>(
            recorder.record(
                'estimateFee',
                ok({
                    blockTime: 12,
                    minFee: 1,
                    maxFee: 100,
                    minPriorityFee: 1,
                    levels: [
                        {
                            feePerUnit: '20000000000',
                            feeLimit: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.estimatedGasLimit,
                        },
                    ],
                }),
            ),
        ),
        getAccountInfo: mock<StakingBlockchain['getAccountInfo']>(
            recorder.record(
                'getAccountInfo',
                ok({
                    descriptor: account.descriptor,
                    balance: account.balance,
                    availableBalance: account.availableBalance,
                    empty: false,
                    history: { total: 1, unconfirmed: 0 },
                    misc: {
                        ...account.misc,
                        confirmedNonce: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.confirmedNonce,
                    },
                }),
            ),
        ),
        getInfo: notExpected('getInfo'),
        pushTransaction: mock<StakingBlockchain['pushTransaction']>(
            recorder.record(
                'pushTransaction',
                ok({ txid: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.txid }),
            ),
        ),
    };
    const connect = {
        ethereumSignTransaction: mock<StakingConnect['ethereumSignTransaction']>(
            recorder.record(
                'ethereumSignTransaction',
                ok({
                    v: '0x0',
                    r: '0x1',
                    s: '0x2',
                    serializedTx: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.serializedTx,
                }),
            ),
        ),
        solanaSignTransaction: notExpected('solanaSignTransaction'),
        cardanoComposeTransaction: notExpected('cardanoComposeTransaction'),
        cardanoSignTransaction: notExpected('cardanoSignTransaction'),
        tronComposeTransaction: notExpected('tronComposeTransaction'),
        tronSignTransaction: notExpected('tronSignTransaction'),
    };
    const queryClient = mockStakingQueryClient();
    const productsDeps: StakingProductsCompositionRootDeps = {
        queryClient,
        getTrezorConnect: (): StakingConnect => connect,
        getTrezorBlockchain: (): StakingBlockchain => blockchain,
        getBlockchainUrl: notExpected('getBlockchainUrl'),
        platform: 'desktop',
        errorReporter: mockStakingErrorReporter(),
    };
    const adapters = createStakingProductsCompositionRoot(productsDeps);
    let getExtra: () => Extra = () => {
        throw new Error('Services are not composed yet');
    };
    const { services } = createTestCompositionRoot<Extra, State>({
        services: store => {
            const composed: Extra['services'] = {
                queryClient,
                staking: createStakingCompositionRoot({
                    platform: 'desktop',
                    adapters,
                    providers: stakingProviders,
                    deviceAccess: mockStakingDeviceAccess(),
                    dispatch: store.dispatch,
                }),
                analytics: mockDesktopAnalytics(),
                getTradedAccountKeys: mockGetTradedAccountKeys(),
            };

            getExtra = () => ({ services: composed });

            return composed;
        },
        middleware: [prepareStakingMiddleware(() => getExtra())],
        reducer: {
            earn: combineReducers({ staking: stakingReducer }),
            wallet: combineReducers({
                accounts: (state: State['wallet']['accounts'] = [account]) => state,
                blockchain: (state = blockchainInitialState) => state,
                stellarContractTokens: (state = stellarContractTokensInitialState) => state,
                transactions: transactionsReducer,
                settings: (
                    state: WalletSettings = {
                        ...initialWalletSettingsState,
                        ...MOCK_ETHEREUM_STAKING_GOLDEN_SETTINGS,
                    },
                ) => state,
                fees: (state = fees) => state,
            }),
            device: (state = { ...deviceInitialState, selectedDevice }) => state,
            notifications: (state = []) => state,
            tokenDefinitions: (state = {}) => state,
            geolocation: geolocationReducer,
            messageSystem: (state = messageSystemInitialState) => state,
        },
    });

    services.staking.loadStakingProducts();

    const productId = adapters.find(
        ({ descriptor }) => descriptor.networkSymbol === (ethSymbol as NetworkSymbol),
    )?.descriptor.id;

    if (productId === undefined) throw new Error('No Ethereum product is registered.');

    return { store: services.store, recorder, productId, blockchain };
};

type StoredTransaction = Parameters<
    typeof transactionsActions.addTransaction
>[0]['transactions'][number];

// A transaction the account signed, as the backend reports it.
const ownTransaction = (overrides: Partial<StoredTransaction>): StoredTransaction =>
    testMocks.getWalletTransaction({
        descriptor: account.descriptor,
        deviceState: account.deviceState,
        symbol: ethSymbol,
        details: {
            vin: [{ n: 0, isAddress: true, addresses: [account.descriptor], isAccountOwned: true }],
            vout: [],
            size: 0,
            totalInput: '0',
            totalOutput: '0',
        },
        ...overrides,
    });

// Plans, composes and signs the golden stake; the step is signed at nonce 7, ready to broadcast.
const signStake = async (
    store: ReturnType<typeof createStore>['store'],
    productId: StakingProductId,
) => {
    const sessionKey = await store
        .dispatch(
            planStakingOperationThunk({
                accountKey: account.key,
                productId,
                operation: 'stake',
                amount: stakingAmountSchema.parse(MOCK_ETHEREUM_STAKING_GOLDEN_AMOUNTS.stake),
                options: {},
            }),
        )
        .unwrap();

    await store.dispatch(composeStakingStepThunk({ sessionKey })).unwrap();

    const composedSession = selectStakingSession(store.getState(), sessionKey);
    const sessionId = composedSession?.id ?? '';
    const composedStep = composedSession?.steps[0];
    const signing = await store.dispatch(
        signStakingStepThunk({
            sessionKey,
            feeLevel: 'normal',
            sessionId,
            stepId: 'stake',
            quoteId: composedStep?.status === 'composed' ? composedStep.quoteId : '',
        }),
    );

    return {
        sessionKey,
        attempt: { sessionId, stepId: 'stake', attemptId: signing.meta.requestId },
    };
};

describe('ethereum pooled write side on the engine', () => {
    beforeEach(() => {
        jest.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('fails the compose with a retry, not an empty picker, without a normal network fee level', async () => {
        const { store, productId, blockchain } = createStore({
            [ethSymbol]: {
                status: 'loaded',
                data: { ...MOCK_ETHEREUM_STAKING_GOLDEN_FEE_INFO, levels: [] },
            },
        });
        const sessionKey = await store
            .dispatch(
                planStakingOperationThunk({
                    accountKey: account.key,
                    productId,
                    operation: 'stake',
                    amount: stakingAmountSchema.parse(MOCK_ETHEREUM_STAKING_GOLDEN_AMOUNTS.stake),
                    options: {},
                }),
            )
            .unwrap();

        const composed = await store.dispatch(composeStakingStepThunk({ sessionKey }));

        expect(composed.payload).toBe('adapter-failed');
        expect(blockchain.estimateFee).not.toHaveBeenCalled();
        expect(selectStakingSession(store.getState(), sessionKey)?.steps[0]).toMatchObject({
            status: 'pending',
            error: { kind: 'compose-failed', code: 'network-fee-levels-unavailable' },
        });
    });

    it('plans, composes, signs and broadcasts a stake as the legacy desktop actions did', async () => {
        const { store, recorder, productId } = createStore();
        const sessionKey = getStakingSessionKey({
            accountKey: account.key,
            productId,
            operation: 'stake',
        });

        await expect(
            store
                .dispatch(
                    planStakingOperationThunk({
                        accountKey: account.key,
                        productId,
                        operation: 'stake',
                        amount: stakingAmountSchema.parse(
                            MOCK_ETHEREUM_STAKING_GOLDEN_AMOUNTS.stake,
                        ),
                        options: {},
                    }),
                )
                .unwrap(),
        ).resolves.toBe(sessionKey);

        await store.dispatch(composeStakingStepThunk({ sessionKey })).unwrap();
        const compose = recorder.take();

        const composedSession = selectStakingSession(store.getState(), sessionKey);
        const sessionId = composedSession?.id ?? '';
        const composedStep = composedSession?.steps[0];
        const signing = await store.dispatch(
            signStakingStepThunk({
                sessionKey,
                feeLevel: 'normal',
                sessionId,
                stepId: 'stake',
                quoteId: composedStep?.status === 'composed' ? composedStep.quoteId : '',
            }),
        );
        const sign = recorder.take();

        expect(signStakingStepThunk.fulfilled.match(signing)).toBe(true);
        await expect(
            store
                .dispatch(
                    broadcastStakingStepThunk({
                        sessionKey,
                        attempt: { sessionId, stepId: 'stake', attemptId: signing.meta.requestId },
                    }),
                )
                .unwrap(),
        ).resolves.toEqual({ txid: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.txid });
        const push = recorder.take();

        const golden = mockEthereumStakingGoldenPayloads.desktop.stake;

        expect(compose).toEqual(golden.compose);
        // The engine adds its call id to the device call, so a cancel interrupts that call alone.
        const deviceCall = sign.at(-1);

        expect(deviceCall?.params).toMatchObject({ callId: MOCK_STAKING_DEVICE_CALL_ID });
        expect({ ...deviceCall, params: withoutCallId(deviceCall?.params) }).toEqual(
            golden.sign.at(-1),
        );
        expect(push).toEqual(mockEthereumStakingGoldenPayloads.mobile.stake.push);

        const session = selectStakingSession(store.getState(), sessionKey);

        expect(session?.steps).toEqual([
            expect.objectContaining({
                id: 'stake',
                status: 'done',
                txid: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.txid,
            }),
        ]);
        expect(store.getState().wallet.transactions.transactions[account.key]).toEqual([
            expect.objectContaining({
                txid: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.txid,
                amount: MOCK_ETHEREUM_STAKING_GOLDEN_AMOUNTS.stake,
                ethereumSpecific: expect.objectContaining({
                    nonce: Number(MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.confirmedNonce),
                }),
            }),
        ]);
        expect(fetchAndUpdateAccountThunk).toHaveBeenCalledWith({ accountKey: account.key });
    });

    it('settles a broadcast retried after a lost push reply once the transaction mined', async () => {
        const { store, productId, blockchain } = createStore();
        const sessionKey = await store
            .dispatch(
                planStakingOperationThunk({
                    accountKey: account.key,
                    productId,
                    operation: 'stake',
                    amount: stakingAmountSchema.parse(MOCK_ETHEREUM_STAKING_GOLDEN_AMOUNTS.stake),
                    options: {},
                }),
            )
            .unwrap();

        await store.dispatch(composeStakingStepThunk({ sessionKey })).unwrap();

        const composedSession = selectStakingSession(store.getState(), sessionKey);
        const sessionId = composedSession?.id ?? '';
        const composedStep = composedSession?.steps[0];
        const signing = await store.dispatch(
            signStakingStepThunk({
                sessionKey,
                feeLevel: 'normal',
                sessionId,
                stepId: 'stake',
                quoteId: composedStep?.status === 'composed' ? composedStep.quoteId : '',
            }),
        );
        const attempt = { sessionId, stepId: 'stake', attemptId: signing.meta.requestId };

        blockchain.pushTransaction.mockImplementationOnce(() =>
            Promise.resolve(err({ code: 'Failure_UnknownCode', message: 'timeout' })),
        );

        await expect(
            store.dispatch(broadcastStakingStepThunk({ sessionKey, attempt })).unwrap(),
        ).rejects.toBe('adapter-failed');

        // The node took it anyway; the next sync reports it mined, and a push now gets nonce too low.
        store.dispatch(
            transactionsActions.addTransaction({
                account,
                transactions: [
                    testMocks.getWalletTransaction({
                        descriptor: account.descriptor,
                        deviceState: account.deviceState,
                        symbol: ethSymbol,
                        txid: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.signedTxid,
                    }),
                ],
            }),
        );

        await expect(
            store.dispatch(broadcastStakingStepThunk({ sessionKey, attempt })).unwrap(),
        ).resolves.toEqual({ txid: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.signedTxid });
        expect(blockchain.pushTransaction).toHaveBeenCalledTimes(1);
        expect(selectStakingSession(store.getState(), sessionKey)?.steps).toEqual([
            expect.objectContaining({
                status: 'done',
                txid: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.signedTxid,
            }),
        ]);
    });

    it('drops the signature once the transaction mined and failed, and prepares the step again', async () => {
        const { store, productId, blockchain } = createStore();
        const { sessionKey, attempt } = await signStake(store, productId);

        blockchain.pushTransaction.mockImplementationOnce(() =>
            Promise.resolve(err({ code: 'Failure_UnknownCode', message: 'timeout' })),
        );

        await expect(
            store.dispatch(broadcastStakingStepThunk({ sessionKey, attempt })).unwrap(),
        ).rejects.toBe('adapter-failed');

        store.dispatch(
            transactionsActions.addTransaction({
                account,
                transactions: [
                    ownTransaction({
                        type: 'failed',
                        txid: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.signedTxid,
                        ethereumSpecific: { status: 0, nonce: 7, gasLimit: 520_000 },
                    }),
                ],
            }),
        );

        await expect(
            store.dispatch(broadcastStakingStepThunk({ sessionKey, attempt })).unwrap(),
        ).rejects.toBe('adapter-failed');
        expect(blockchain.pushTransaction).toHaveBeenCalledTimes(1);
        expect(selectStakingSession(store.getState(), sessionKey)?.steps).toEqual([
            expect.objectContaining({
                status: 'pending',
                error: {
                    kind: 'broadcast-failed',
                    code: 'transaction-failed',
                    isAccountStale: true,
                },
            }),
        ]);
    });

    it('refuses to push once another own transaction took the nonce, and prepares the step again', async () => {
        const { store, productId, blockchain } = createStore();
        const { sessionKey, attempt } = await signStake(store, productId);

        // A payment from the same account at nonce 7 synced in while the review was open.
        store.dispatch(
            transactionsActions.addTransaction({
                account,
                transactions: [
                    ownTransaction({
                        txid: '0x00000000000000000000000000000000000000000000000000000000000000a7',
                        blockHeight: undefined,
                        ethereumSpecific: { status: -1, nonce: 7, gasLimit: 21_000 },
                    }),
                ],
            }),
        );

        await expect(
            store.dispatch(broadcastStakingStepThunk({ sessionKey, attempt })).unwrap(),
        ).rejects.toBe('adapter-failed');
        expect(blockchain.pushTransaction).not.toHaveBeenCalled();
        expect(selectStakingSession(store.getState(), sessionKey)?.steps).toEqual([
            expect.objectContaining({
                status: 'pending',
                error: { kind: 'broadcast-failed', code: 'nonce-occupied', isAccountStale: true },
            }),
        ]);
    });
});
