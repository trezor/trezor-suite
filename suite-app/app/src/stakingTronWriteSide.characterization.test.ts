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
    selectStakingCurrentStep,
    selectStakingSession,
    signStakingStepThunk,
    stakingReducer,
} from '@suite-common/earn-staking';
import {
    MOCK_STAKING_DEVICE_CALL_ID,
    mockStakingDeviceAccess,
    mockStakingQueryClient,
} from '@suite-common/earn-staking/mocks';
import { reportTronVoteTxid } from '@suite-common/earn-staking-api';
import {
    stakingAmountSchema,
    toTronResourceOptions,
    toTronVoteOptions,
} from '@suite-common/earn-staking-common';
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
    accountsActions,
    blockchainInitialState,
    fetchAndUpdateAccountThunk,
    initialWalletSettingsState,
    stellarContractTokensInitialState,
    transactionsActions,
    transactionsInitialState,
} from '@suite-common/wallet-core';
import type { Account, FeesState, WalletSettings } from '@suite-common/wallet-types';
import {
    MOCK_TRON_STAKING_GOLDEN_AMOUNTS,
    MOCK_TRON_STAKING_GOLDEN_BACKEND,
    MOCK_TRON_STAKING_GOLDEN_BLOCK_HEIGHT,
    MOCK_TRON_STAKING_GOLDEN_DEVICE,
    MOCK_TRON_STAKING_GOLDEN_FEE_INFO,
    MOCK_TRON_STAKING_GOLDEN_RESPONSES,
    MOCK_TRON_STAKING_GOLDEN_SETTINGS,
    MOCK_TRON_STAKING_GOLDEN_VOTES,
    type TronStakingGoldenCall,
    type TronStakingGoldenOperation,
    createTronStakingGoldenRecorder,
    mockGetTradedAccountKeys,
    mockTronStakingGoldenAccount,
    mockTronStakingGoldenPayloads,
} from '@suite-common/wallet-types/mocks';
import type { GetTrezorBlockchain } from '@trezor/blockchain-core';
import type { GetTrezorConnect } from '@trezor/connect';
import { mock } from '@trezor/dependency-injection';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';
import { ok } from '@trezor/type-utils';

// The write side of the Tron native product driven by the real engine on the desktop root: the
// stake plan's freeze composed, signed and broadcast with its placeholder, settled by the
// middleware once the backend reports it mined, then the vote composed with the allocation given
// at that moment, reported before the push and pushed, as the legacy pages did. The account
// refresh after a broadcast is kept out, as the engine suite keeps it out; the vote's report
// reaches the Earn API client, which is scripted.
jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    fetchAndUpdateAccountThunk: jest.fn(() => () => Promise.resolve()),
}));
jest.mock('@suite-common/earn-staking-api', () => ({
    ...jest.requireActual('@suite-common/earn-staking-api'),
    reportTronVoteTxid: jest.fn(),
}));

// Legacy passed neither a call id nor the chunkify setting to the sign, nor the alternative RPC
// flag to the push; all three are checked apart.
const withoutParams = (call: TronStakingGoldenCall, keys: string[]): TronStakingGoldenCall => {
    if (typeof call.params !== 'object' || call.params === null) return call;

    return {
        method: call.method,
        params: Object.fromEntries(
            Object.entries(call.params).filter(([key]) => !keys.includes(key)),
        ),
    };
};

type State = BroadcastStakingStepThunkState;
type Extra = BroadcastStakingStepThunkDeps & StakingMiddlewareDeps;
type StakingBlockchain = ReturnType<GetTrezorBlockchain<StakingProductsBlockchainMethod>>;
type StakingConnect = ReturnType<GetTrezorConnect<StakingProductsConnectMethod>>;
type MinedTransaction = Parameters<
    typeof transactionsActions.addTransaction
>[0]['transactions'][number];

const notExpected = (method: string) => (): never => {
    throw new Error(`Method ${method} was not expected to be called`);
};

const trxSymbol = asNetworkSymbol('trx');
const POLL_INTERVAL_MS = 2_000;
const freezeAccount = mockTronStakingGoldenAccount('freeze');
const frozenAccount = mockTronStakingGoldenAccount('vote');
const selectedDevice = mockSuiteDevice({
    ...MOCK_TRON_STAKING_GOLDEN_DEVICE,
    connected: true,
    available: true,
});

const feesState: FeesState = {
    [trxSymbol]: { status: 'loaded', data: MOCK_TRON_STAKING_GOLDEN_FEE_INFO },
};

const VOTE_OPTIONS = toTronVoteOptions(
    MOCK_TRON_STAKING_GOLDEN_VOTES.map(({ address, count }) => ({ address, votes: count })),
);

// The freeze as the backend reports it mined, which settles the awaiting step.
const minedFreeze: MinedTransaction = {
    ...(mockTronStakingGoldenPayloads.freeze.pendingTransaction as Omit<
        MinedTransaction,
        'txid' | 'blockTime' | 'descriptor' | 'deviceState' | 'symbol'
    >),
    txid: MOCK_TRON_STAKING_GOLDEN_RESPONSES.txids.freeze,
    blockHeight: MOCK_TRON_STAKING_GOLDEN_BLOCK_HEIGHT + 1,
    blockTime: 1_800_000_003,
    descriptor: freezeAccount.descriptor,
    deviceState: freezeAccount.deviceState,
    symbol: freezeAccount.symbol,
};

// The vote as the backend reports it mined, which settles the plan's last step.
const minedVote: MinedTransaction = {
    ...(mockTronStakingGoldenPayloads.vote.pendingTransaction as Omit<
        MinedTransaction,
        'txid' | 'blockTime' | 'descriptor' | 'deviceState' | 'symbol'
    >),
    txid: MOCK_TRON_STAKING_GOLDEN_RESPONSES.txids.vote,
    blockHeight: MOCK_TRON_STAKING_GOLDEN_BLOCK_HEIGHT + 2,
    blockTime: 1_800_000_006,
    descriptor: frozenAccount.descriptor,
    deviceState: frozenAccount.deviceState,
    symbol: frozenAccount.symbol,
};

const accountsReducer = (state: Account[] = [freezeAccount], action: UnknownAction): Account[] =>
    accountsActions.updateAccount.match(action) ? [action.payload.account] : state;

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

type CreateStoreParams = {
    pushedTxids?: Partial<Record<TronStakingGoldenOperation, string>>;
};

const createStore = ({ pushedTxids = {} }: CreateStoreParams = {}) => {
    const recorder = createTronStakingGoldenRecorder();
    // The replies follow the step under way: the freeze first, the vote once it confirmed.
    let operation: TronStakingGoldenOperation = 'freeze';
    const scripted =
        <TResponse>(
            method: TronStakingGoldenCall['method'],
            respond: (operation: TronStakingGoldenOperation) => TResponse,
        ) =>
        (params: unknown) =>
            recorder.record(method, respond(operation))(params);

    const blockchain = {
        getInfo: mock<StakingBlockchain['getInfo']>(
            scripted('getInfo', () =>
                ok({
                    url: MOCK_TRON_STAKING_GOLDEN_BACKEND.url,
                    name: 'Tron',
                    shortcut: 'trx',
                    testnet: false,
                    version: '1',
                    decimals: 6,
                    network: 'mainnet',
                    blockHeight: MOCK_TRON_STAKING_GOLDEN_BACKEND.blockHeight,
                    blockHash: MOCK_TRON_STAKING_GOLDEN_BACKEND.blockHash,
                }),
            ),
        ),
        estimateFee: notExpected('estimateFee'),
        getAccountInfo: notExpected('getAccountInfo'),
        pushTransaction: mock<StakingBlockchain['pushTransaction']>(
            scripted('pushTransaction', current =>
                ok({
                    txid: pushedTxids[current] ?? MOCK_TRON_STAKING_GOLDEN_RESPONSES.txids[current],
                }),
            ),
        ),
    };
    const connect: StakingConnect = {
        tronComposeTransaction: mock<StakingConnect['tronComposeTransaction']>(
            scripted('tronComposeTransaction', current =>
                ok(MOCK_TRON_STAKING_GOLDEN_RESPONSES.composedTransactions[current]),
            ),
        ),
        tronSignTransaction: mock<StakingConnect['tronSignTransaction']>(
            scripted('tronSignTransaction', current =>
                ok(MOCK_TRON_STAKING_GOLDEN_RESPONSES.signedTransactions[current]),
            ),
        ),
        ethereumSignTransaction: notExpected('ethereumSignTransaction'),
        solanaSignTransaction: notExpected('solanaSignTransaction'),
        cardanoComposeTransaction: notExpected('cardanoComposeTransaction'),
        cardanoSignTransaction: notExpected('cardanoSignTransaction'),
    };
    // The reporter posts the call legacy made, which earn-staking-api's own test pins.
    jest.mocked(reportTronVoteTxid).mockImplementation(async txid => {
        await scripted('reportStakingTxIds', () => ({}))({
            body: { txid, network: 'tron', kind: 'vote' },
        });

        return { success: true };
    });

    const errorReporter = mockStakingErrorReporter();
    const productsDeps: StakingProductsCompositionRootDeps = {
        queryClient: mockStakingQueryClient(),
        getTrezorConnect: (): StakingConnect => connect,
        getTrezorBlockchain: (): StakingBlockchain => blockchain,
        getBlockchainUrl: notExpected('getBlockchainUrl'),
        platform: 'desktop',
        errorReporter,
    };
    const adapters = createStakingProductsCompositionRoot(productsDeps);

    const productId = adapters.find(
        ({ descriptor }) => descriptor.networkSymbol === (trxSymbol as NetworkSymbol),
    )?.descriptor.id;

    if (productId === undefined) throw new Error('No Tron product is registered.');

    let getExtra: () => Extra = () => {
        throw new Error('Services are not composed yet');
    };
    const { services } = createTestCompositionRoot<Extra, State>({
        services: store => {
            const composed: Extra['services'] = {
                queryClient: mockStakingQueryClient(),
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
                accounts: accountsReducer,
                blockchain: (state = blockchainInitialState) => state,
                stellarContractTokens: (state = stellarContractTokensInitialState) => state,
                transactions: transactionsReducer,
                settings: (
                    state: WalletSettings = {
                        ...initialWalletSettingsState,
                        ...MOCK_TRON_STAKING_GOLDEN_SETTINGS,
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

    return {
        store: services.store,
        recorder,
        productId,
        errorReporter,
        confirmFreeze: () => {
            operation = 'vote';
        },
    };
};

type Store = ReturnType<typeof createStore>['store'];

// Signs the session's current step and returns the attempt the review showed, as the hook does.
const signReviewed = async (store: Store, sessionKey: StakingSessionKey) => {
    const session = selectStakingSession(store.getState(), sessionKey);
    const step = selectStakingCurrentStep(store.getState(), sessionKey);
    const sessionId = session?.id ?? '';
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
        attempt: { sessionId, stepId: step?.id ?? '', attemptId: signing.meta.requestId },
    };
};

const expectLegacyCalls = (
    calls: { compose: readonly TronStakingGoldenCall[]; sign: readonly TronStakingGoldenCall[] },
    operation: TronStakingGoldenOperation,
) => {
    const golden = mockTronStakingGoldenPayloads[operation];

    expect(calls.compose).toEqual(golden.compose);
    expect(calls.sign.map(call => withoutParams(call, ['callId', 'chunkify']))).toEqual(
        golden.sign,
    );
    expect(calls.sign.at(-1)?.params).toMatchObject({
        callId: MOCK_STAKING_DEVICE_CALL_ID,
        chunkify: MOCK_TRON_STAKING_GOLDEN_SETTINGS.addressDisplayType === 'chunked',
    });
};

const runStake = async (params: CreateStoreParams = {}) => {
    const { store, recorder, productId, errorReporter, confirmFreeze } = createStore(params);

    const sessionKey = await store
        .dispatch(
            planStakingOperationThunk({
                accountKey: freezeAccount.key,
                productId,
                operation: 'stake',
                amount: stakingAmountSchema.parse(MOCK_TRON_STAKING_GOLDEN_AMOUNTS.freeze),
                options: toTronResourceOptions('bandwidth'),
            }),
        )
        .unwrap();

    await store.dispatch(composeStakingStepThunk({ sessionKey })).unwrap();
    const freezeCompose = recorder.take();
    const freezeReviewed = await signReviewed(store, sessionKey);
    const freezeSign = recorder.take();
    const freezeBroadcast = await store
        .dispatch(broadcastStakingStepThunk(freezeReviewed))
        .unwrap();
    const freezePush = recorder.take();

    return {
        store,
        recorder,
        sessionKey,
        errorReporter,
        freeze: {
            compose: freezeCompose,
            sign: freezeSign,
            push: freezePush,
            broadcast: freezeBroadcast,
        },
        // The backend reports the freeze mined and the account with its frozen balance.
        confirmFreeze: async () => {
            confirmFreeze();
            store.dispatch(
                transactionsActions.addTransaction({
                    account: freezeAccount,
                    transactions: [minedFreeze],
                }),
            );
            await jest.advanceTimersByTimeAsync(POLL_INTERVAL_MS);
            store.dispatch(accountsActions.updateAccount(frozenAccount));
        },
        // The backend reports the vote mined.
        confirmVote: async () => {
            store.dispatch(
                transactionsActions.addTransaction({
                    account: frozenAccount,
                    transactions: [minedVote],
                }),
            );
            await jest.advanceTimersByTimeAsync(POLL_INTERVAL_MS);
        },
        runVote: async () => {
            await store
                .dispatch(composeStakingStepThunk({ sessionKey, stepOptions: VOTE_OPTIONS }))
                .unwrap();
            const compose = recorder.take();
            const composedStep = selectStakingCurrentStep(store.getState(), sessionKey);
            const reviewed = await signReviewed(store, sessionKey);
            const sign = recorder.take();
            const broadcast = await store.dispatch(broadcastStakingStepThunk(reviewed)).unwrap();
            const afterSign = recorder.take();

            return { compose, composedStep, sign, afterSign, broadcast };
        },
    };
};

describe('tron native write side on the engine', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        jest.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    it('freezes, waits for the freeze to mine, then votes with the allocation given at that moment and waits for the vote, as the legacy pages did', async () => {
        const { store, sessionKey, errorReporter, freeze, confirmFreeze, confirmVote, runVote } =
            await runStake();

        expectLegacyCalls(freeze, 'freeze');
        expect(freeze.push.map(call => withoutParams(call, ['disableAlternativeRPC']))).toEqual(
            mockTronStakingGoldenPayloads.freeze.push,
        );
        expect(freeze.broadcast).toEqual({ txid: MOCK_TRON_STAKING_GOLDEN_RESPONSES.txids.freeze });

        // The freeze awaits its confirmation; the placeholder shows it with the engine's deadline.
        expect(selectStakingCurrentStep(store.getState(), sessionKey)).toMatchObject({
            id: 'freeze',
            status: 'awaiting',
            txid: MOCK_TRON_STAKING_GOLDEN_RESPONSES.txids.freeze,
        });
        expect(store.getState().wallet.transactions.transactions[freezeAccount.key]).toEqual([
            expect.objectContaining({
                ...(mockTronStakingGoldenPayloads.freeze.pendingTransaction as Record<
                    string,
                    unknown
                >),
                txid: MOCK_TRON_STAKING_GOLDEN_RESPONSES.txids.freeze,
                blockHeight: undefined,
                deadline: MOCK_TRON_STAKING_GOLDEN_BLOCK_HEIGHT + 300,
            }),
        ]);
        expect(
            (
                await store.dispatch(
                    composeStakingStepThunk({ sessionKey, stepOptions: VOTE_OPTIONS }),
                )
            ).payload,
        ).toBe('step-not-ready');

        await confirmFreeze();

        expect(selectStakingCurrentStep(store.getState(), sessionKey)).toMatchObject({
            id: 'vote',
            status: 'pending',
        });

        const vote = await runVote();

        expect(vote.composedStep).toMatchObject({
            id: 'vote',
            status: 'composed',
            stepOptions: VOTE_OPTIONS,
        });
        expectLegacyCalls(vote, 'vote');
        // The vote's txid reached the Earn API before the push.
        expect(vote.afterSign.map(call => withoutParams(call, ['disableAlternativeRPC']))).toEqual([
            ...mockTronStakingGoldenPayloads.vote.report,
            ...mockTronStakingGoldenPayloads.vote.push,
        ]);
        expect(vote.broadcast).toEqual({ txid: MOCK_TRON_STAKING_GOLDEN_RESPONSES.txids.vote });

        // The vote awaits its confirmation too, as every legacy Tron flow did before it completed.
        expect(selectStakingCurrentStep(store.getState(), sessionKey)).toMatchObject({
            id: 'vote',
            status: 'awaiting',
            txid: MOCK_TRON_STAKING_GOLDEN_RESPONSES.txids.vote,
        });
        // Legacy left the bandwidth the vote spent off its placeholder; the kit names it as for
        // the other four, so the transaction detail shows it.
        const votePlaceholder = mockTronStakingGoldenPayloads.vote.pendingTransaction as {
            tronSpecific: Record<string, unknown>;
        } & Record<string, unknown>;

        expect(store.getState().wallet.transactions.transactions[frozenAccount.key]).toEqual([
            expect.objectContaining({
                ...votePlaceholder,
                txid: MOCK_TRON_STAKING_GOLDEN_RESPONSES.txids.vote,
                tronSpecific: {
                    ...votePlaceholder.tronSpecific,
                    bandwidthUsage: String(
                        MOCK_TRON_STAKING_GOLDEN_RESPONSES.composedTransactions.vote.bandwidth,
                    ),
                },
            }),
        ]);
        expect(errorReporter.captureException).not.toHaveBeenCalled();
        expect(fetchAndUpdateAccountThunk).toHaveBeenCalledWith({ accountKey: frozenAccount.key });

        await confirmVote();

        expect(selectStakingSession(store.getState(), sessionKey)?.steps).toEqual([
            expect.objectContaining({
                id: 'freeze',
                status: 'done',
                txid: MOCK_TRON_STAKING_GOLDEN_RESPONSES.txids.freeze,
            }),
            expect.objectContaining({
                id: 'vote',
                status: 'done',
                txid: MOCK_TRON_STAKING_GOLDEN_RESPONSES.txids.vote,
            }),
        ]);
        expect(selectStakingCurrentStep(store.getState(), sessionKey)).toBeNull();
    });

    it('reports a vote the node answers with another txid than the one reported', async () => {
        const otherTxid = 'b'.repeat(64);
        const { errorReporter, confirmFreeze, runVote } = await runStake({
            pushedTxids: { vote: otherTxid },
        });

        await confirmFreeze();
        const vote = await runVote();

        // The session goes on under the signed txid, which the Earn API attributes the vote by.
        expect(vote.broadcast).toEqual({ txid: MOCK_TRON_STAKING_GOLDEN_RESPONSES.txids.vote });
        expect(errorReporter.captureException).toHaveBeenCalledWith(
            'TRON vote broadcast txid differs from the reported signed txid.',
            {
                tags: {
                    'error.code': 'tron_staking_broadcast_txid_mismatch',
                    'error.kind': 'vote',
                    'network.symbol': 'trx',
                },
                level: 'fatal',
            },
        );
    });
});
