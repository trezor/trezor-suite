import { type UnknownAction, combineReducers } from '@reduxjs/toolkit';

import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { deviceInitialState } from '@suite-common/device';
import {
    type BroadcastStakingStepThunkDeps,
    type BroadcastStakingStepThunkState,
    type StakingMiddlewareDeps,
    type StakingSessionKey,
    broadcastStakingStepThunk,
    composeStakingStepThunk,
    createStakingCompositionRoot,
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
import { stakingAmountSchema } from '@suite-common/earn-staking-common';
import { mockStakingErrorReporter } from '@suite-common/earn-staking-common/mocks';
// eslint-disable-next-line @typescript-eslint/no-restricted-imports -- this oracle runs the real products beside the real engine, which only the app package may import together
import {
    type StakingProductsBlockchainMethod,
    type StakingProductsCompositionRootDeps,
    type StakingProductsConnectMethod,
    createStakingProductsCompositionRoot,
    stakingProviders,
} from '@suite-common/earn-staking-products';
import { messageSystemInitialState } from '@suite-common/message-system';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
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
    MOCK_SOLANA_STAKING_GOLDEN_AMOUNTS,
    MOCK_SOLANA_STAKING_GOLDEN_BACKEND,
    MOCK_SOLANA_STAKING_GOLDEN_DEVICE,
    MOCK_SOLANA_STAKING_GOLDEN_FEE_INFO,
    MOCK_SOLANA_STAKING_GOLDEN_NEXT_BLOCKHASH,
    MOCK_SOLANA_STAKING_GOLDEN_NOW,
    MOCK_SOLANA_STAKING_GOLDEN_RESPONSES,
    MOCK_SOLANA_STAKING_GOLDEN_RPC,
    MOCK_SOLANA_STAKING_GOLDEN_SCENARIOS,
    MOCK_SOLANA_STAKING_GOLDEN_SETTINGS,
    type SolanaStakingGoldenBlockhash,
    createSolanaStakingGoldenRecorder,
    mockGetTradedAccountKeys,
    mockSolanaStakingGoldenAccount,
    mockSolanaStakingGoldenConnection,
    mockSolanaStakingGoldenPayloads,
} from '@suite-common/wallet-types/mocks';
import type { GetTrezorBlockchain } from '@trezor/blockchain-core';
import type { GetTrezorConnect } from '@trezor/connect';
import { mock } from '@trezor/dependency-injection';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';
import { SOLANA_BLOCKHASH_VALIDITY_BLOCKS } from '@trezor/network-solana/constants';
import type * as solanaRuntime from '@trezor/network-solana/runtime';
import { ok } from '@trezor/type-utils';

// Legacy passed no call id; the engine's is checked apart.
const withoutCallId = (params: unknown) => {
    if (typeof params !== 'object' || params === null) return params;

    const { callId: _callId, ...rest } = params as Record<string, unknown>;

    return rest;
};

// The write side of the Solana delegation product driven by the real engine on the desktop root:
// the plan, compose, sign and broadcast thunks on the golden stake, with the device and the
// backend scripted as the recordings were and the runtime builders on the scripted chain. The
// account refresh after the broadcast is kept out, as the engine suite keeps it out.
jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    fetchAndUpdateAccountThunk: jest.fn(() => () => Promise.resolve()),
}));

type SolanaRuntime = typeof solanaRuntime;

// The blockhash the chain answers with; a test that lets a signature expire moves it on.
let mockLatestBlockhash: SolanaStakingGoldenBlockhash = MOCK_SOLANA_STAKING_GOLDEN_RPC;

const mockConnection = mockSolanaStakingGoldenConnection(
    MOCK_SOLANA_STAKING_GOLDEN_SCENARIOS.stake,
    () => mockLatestBlockhash,
);

// The connection factory alone is replaced: the builders run on the scripted chain state.
jest.mock('@trezor/network-solana/runtime', () => ({
    __esModule: true,
    default: async () => ({
        ...(await jest.requireActual<SolanaRuntime>('@trezor/network-solana/runtime').default()),
        selectSolanaConnection: () => mockConnection,
    }),
}));

type State = BroadcastStakingStepThunkState;
type Extra = BroadcastStakingStepThunkDeps & StakingMiddlewareDeps;
type StakingBlockchain = ReturnType<GetTrezorBlockchain<StakingProductsBlockchainMethod>>;
type StakingConnect = ReturnType<GetTrezorConnect<StakingProductsConnectMethod>>;

// A method no Solana operation reaches; typed as returning never, so it fits any signature.
const notExpected = (method: string) => (): never => {
    throw new Error(`Method ${method} was not expected to be called`);
};

const solSymbol = asNetworkSymbol('sol');
const account = mockSolanaStakingGoldenAccount('stake');
const selectedDevice = mockSuiteDevice({
    ...MOCK_SOLANA_STAKING_GOLDEN_DEVICE,
    connected: true,
    available: true,
});

const feesState: FeesState = {
    [solSymbol]: { status: 'loaded', data: MOCK_SOLANA_STAKING_GOLDEN_FEE_INFO },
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

const createStore = () => {
    const recorder = createSolanaStakingGoldenRecorder();
    const blockchain = {
        getInfo: mock<StakingBlockchain['getInfo']>(() =>
            Promise.resolve(
                ok({
                    url: MOCK_SOLANA_STAKING_GOLDEN_BACKEND.url,
                    name: 'Solana',
                    shortcut: 'sol',
                    testnet: false,
                    version: '1',
                    decimals: 9,
                    blockHeight: MOCK_SOLANA_STAKING_GOLDEN_BACKEND.blockHeight,
                    blockHash: MOCK_SOLANA_STAKING_GOLDEN_RPC.blockhash,
                    network: 'mainnet-beta',
                }),
            ),
        ),
        estimateFee: mock<StakingBlockchain['estimateFee']>(
            recorder.record(
                'estimateFee',
                ok({
                    blockTime: -1,
                    minFee: 5000,
                    maxFee: 1_000_000_000,
                    minPriorityFee: 0,
                    levels: [MOCK_SOLANA_STAKING_GOLDEN_RESPONSES.estimatedFee],
                }),
            ),
        ),
        getAccountInfo: notExpected('getAccountInfo'),
        pushTransaction: mock<StakingBlockchain['pushTransaction']>(
            recorder.record(
                'pushTransaction',
                ok({ txid: MOCK_SOLANA_STAKING_GOLDEN_RESPONSES.txid }),
            ),
        ),
    };
    const connect = {
        solanaSignTransaction: mock<StakingConnect['solanaSignTransaction']>(
            recorder.record(
                'solanaSignTransaction',
                ok({ signature: MOCK_SOLANA_STAKING_GOLDEN_RESPONSES.signature }),
            ),
        ),
        ethereumSignTransaction: notExpected('ethereumSignTransaction'),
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
                        ...MOCK_SOLANA_STAKING_GOLDEN_SETTINGS,
                    },
                ) => state,
                fees: (state = feesState) => state,
            }),
            device: (state = { ...deviceInitialState, selectedDevice }) => state,
            notifications: (state = []) => state,
            tokenDefinitions: (state = {}) => state,
            messageSystem: (state = messageSystemInitialState) => state,
        },
    });

    services.staking.loadStakingProducts();

    const productId = adapters.find(
        ({ descriptor }) =>
            descriptor.networkSymbol === (solSymbol as NetworkSymbol) &&
            descriptor.providerId === 'everstake',
    )?.descriptor.id;

    if (productId === undefined) throw new Error('No Solana Everstake product is registered.');

    return { store: services.store, recorder, productId };
};

type Store = ReturnType<typeof createStore>['store'];

// Signs the session's step and returns the attempt the review showed, as the hook does.
const signReviewed = async (store: Store, sessionKey: StakingSessionKey) => {
    const session = selectStakingSession(store.getState(), sessionKey);
    const sessionId = session?.id ?? '';
    const step = session?.steps[0];
    const signing = await store.dispatch(
        signStakingStepThunk({
            sessionKey,
            feeLevel: 'normal',
            sessionId,
            stepId: step?.id ?? '',
            quoteId: step?.status === 'composed' ? step.quoteId : '',
        }),
    );

    expect(signStakingStepThunk.fulfilled.match(signing)).toBe(true);

    return {
        sessionKey,
        attempt: {
            sessionId,
            stepId: session?.plan.steps[0]?.id ?? '',
            attemptId: signing.meta.requestId,
        },
    };
};

describe('solana delegation write side on the engine', () => {
    beforeEach(() => {
        jest.useFakeTimers({ legacyFakeTimers: false, now: MOCK_SOLANA_STAKING_GOLDEN_NOW });
        jest.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
        mockLatestBlockhash = MOCK_SOLANA_STAKING_GOLDEN_RPC;
    });

    it('plans, composes, signs and broadcasts a stake as the legacy desktop actions did', async () => {
        const { store, recorder, productId } = createStore();

        const sessionKey = await store
            .dispatch(
                planStakingOperationThunk({
                    accountKey: account.key,
                    productId,
                    operation: 'stake',
                    amount: stakingAmountSchema.parse(MOCK_SOLANA_STAKING_GOLDEN_AMOUNTS.stake),
                    options: {},
                }),
            )
            .unwrap();

        await store.dispatch(composeStakingStepThunk({ sessionKey })).unwrap();
        const compose = recorder.take();

        const reviewed = await signReviewed(store, sessionKey);
        const sign = recorder.take();

        await expect(store.dispatch(broadcastStakingStepThunk(reviewed)).unwrap()).resolves.toEqual(
            { txid: MOCK_SOLANA_STAKING_GOLDEN_RESPONSES.txid },
        );
        const push = recorder.take();

        const golden = mockSolanaStakingGoldenPayloads.desktop.stake;

        expect(compose).toEqual(golden.compose);
        // The engine adds its call id to the device call, so a cancel interrupts that call alone.
        expect(sign.at(-1)?.params).toMatchObject({ callId: MOCK_STAKING_DEVICE_CALL_ID });
        expect(sign.map(call => ({ ...call, params: withoutCallId(call.params) }))).toEqual(
            golden.sign,
        );
        expect(push).toEqual([
            {
                method: 'pushTransaction',
                params: {
                    tx: golden.signedTransaction,
                    coin: 'sol',
                    disableAlternativeRPC: false,
                },
            },
        ]);

        const session = selectStakingSession(store.getState(), sessionKey);

        expect(session?.steps).toEqual([
            expect.objectContaining({
                id: 'stake',
                status: 'done',
                txid: MOCK_SOLANA_STAKING_GOLDEN_RESPONSES.txid,
            }),
        ]);
        expect(store.getState().wallet.transactions.transactions[account.key]).toEqual([
            expect.objectContaining({
                txid: MOCK_SOLANA_STAKING_GOLDEN_RESPONSES.txid,
                amount: '1002325380',
                fee: '42500',
                solanaSpecific: {
                    status: 'pending',
                    stakeOperation: { type: 'stake', amount: '1002282880' },
                },
                deadline:
                    MOCK_SOLANA_STAKING_GOLDEN_RPC.lastValidBlockHeight +
                    SOLANA_BLOCKHASH_VALIDITY_BLOCKS,
            }),
        ]);
        expect(fetchAndUpdateAccountThunk).toHaveBeenCalledWith({ accountKey: account.key });
    });

    it('returns an expired signature to composed and signs again on a fresh build', async () => {
        const { store, recorder, productId } = createStore();

        const sessionKey = await store
            .dispatch(
                planStakingOperationThunk({
                    accountKey: account.key,
                    productId,
                    operation: 'stake',
                    amount: stakingAmountSchema.parse(MOCK_SOLANA_STAKING_GOLDEN_AMOUNTS.stake),
                    options: {},
                }),
            )
            .unwrap();

        await store.dispatch(composeStakingStepThunk({ sessionKey })).unwrap();
        recorder.take();

        const firstReviewed = await signReviewed(store, sessionKey);
        const [firstSign] = recorder.take();

        // Past the four fifths of the blockhash validity the signature is no longer sent, and the
        // chain has moved on to a later blockhash.
        jest.setSystemTime(MOCK_SOLANA_STAKING_GOLDEN_NOW + 24_001);
        mockLatestBlockhash = MOCK_SOLANA_STAKING_GOLDEN_NEXT_BLOCKHASH;

        expect((await store.dispatch(broadcastStakingStepThunk(firstReviewed))).payload).toBe(
            'step-expired',
        );
        expect(selectStakingSession(store.getState(), sessionKey)?.steps[0]).toMatchObject({
            status: 'composed',
            error: { kind: 'expired', code: null },
        });

        const secondReviewed = await signReviewed(store, sessionKey);
        const [secondSign] = recorder.take();

        await expect(
            store.dispatch(broadcastStakingStepThunk(secondReviewed)).unwrap(),
        ).resolves.toEqual({ txid: MOCK_SOLANA_STAKING_GOLDEN_RESPONSES.txid });

        // The second signing rebuilt the transaction on the later blockhash.
        const { blockhashHex, lastValidBlockHeight } = MOCK_SOLANA_STAKING_GOLDEN_NEXT_BLOCKHASH;

        expect(firstSign?.method).toBe('solanaSignTransaction');
        expect(secondSign?.method).toBe('solanaSignTransaction');
        expect(JSON.stringify(firstSign?.params)).not.toContain(blockhashHex);
        expect(JSON.stringify(secondSign?.params)).toContain(blockhashHex);
        // The placeholder expires with the blockhash the pushed transaction was signed on.
        expect(store.getState().wallet.transactions.transactions[account.key]).toEqual([
            expect.objectContaining({
                txid: MOCK_SOLANA_STAKING_GOLDEN_RESPONSES.txid,
                deadline: lastValidBlockHeight + SOLANA_BLOCKHASH_VALIDITY_BLOCKS,
            }),
        ]);
    });
});
