import { combineReducers, isFulfilled } from '@reduxjs/toolkit';

import { deviceInitialState } from '@suite-common/device';
import { type MessageSystemState, messageSystemInitialState } from '@suite-common/message-system';
import { mockGetAccountSyncInterval } from '@suite-common/networks/mocks';
import {
    mockGetIsWindowVisible,
    mockOnModalCancel,
    mockSuiteDevice,
} from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    type ComposeSolanaStakingTransactionFeeLevelsThunkDeps,
    type ComposeSolanaStakingTransactionFeeLevelsThunkState,
    type PushStakeTransactionThunkDeps,
    type PushStakeTransactionThunkState,
    WALLET_SDK_SOURCE_MOBILE,
    blockchainInitialState,
    composeSolanaStakingTransactionFeeLevelsThunk,
    earnTransactionsReducer,
    getSolanaStakingUserAgent,
    initialWalletSettingsState,
    prepareSendFormReducer,
    pushStakeTransactionThunk,
    stellarContractTokensInitialState,
    transactionsActions,
    transactionsInitialState,
} from '@suite-common/wallet-core';
import type {
    AccountWithNetworkType,
    BaseStakeType,
    WalletSettings,
} from '@suite-common/wallet-types';
import {
    MOCK_SOLANA_STAKING_GOLDEN_AMOUNTS,
    MOCK_SOLANA_STAKING_GOLDEN_BACKEND,
    MOCK_SOLANA_STAKING_GOLDEN_DEVICE,
    MOCK_SOLANA_STAKING_GOLDEN_FEE_INFO,
    MOCK_SOLANA_STAKING_GOLDEN_NOW,
    MOCK_SOLANA_STAKING_GOLDEN_RESPONSES,
    MOCK_SOLANA_STAKING_GOLDEN_SCENARIOS,
    MOCK_SOLANA_STAKING_GOLDEN_SETTINGS,
    type SolanaStakingGoldenConnection,
    type SolanaStakingGoldenOperation,
    createSolanaStakingGoldenRecorder,
    mockGetTradedAccountKeys,
    mockSolanaStakingGoldenAccount,
    mockSolanaStakingGoldenConnection,
    mockSolanaStakingGoldenPayloads,
    toSolanaStakingGoldenPendingTransaction,
} from '@suite-common/wallet-types/mocks';
import { formatNetworkAmount } from '@suite-common/wallet-utils';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import TrezorConnect from '@trezor/connect';
import { isFinalPrecomposedTransaction } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import type * as solanaRuntime from '@trezor/network-solana/runtime';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';

import {
    type SignSolanaStakingTransactionThunkDeps,
    type SignSolanaStakingTransactionThunkState,
    signSolanaStakingTransactionThunk,
} from './solanaStakingThunks';

// The mobile write path of the Solana delegation product, recorded as the oracle of the Solana
// kit: what the fee-level compose asks the backend, what the sign thunk asks the device, and what
// the push sends, on the P0.1 scenario accounts. The runtime builders run for real on a scripted
// RPC connection and a fixed clock. Removed with the legacy thunks; the recordings stay in the
// fixture.
jest.mock('@trezor/connect', () => ({
    __esModule: true,
    ...jest.requireActual('@trezor/connect'),
    default: { solanaSignTransaction: jest.fn() },
}));
jest.mock('@trezor/blockchain-core', () => ({
    ...jest.requireActual('@trezor/blockchain-core'),
    TrezorBlockchain: {
        estimateFee: jest.fn(),
        getAccountInfo: jest.fn(),
        pushTransaction: jest.fn(),
    },
}));
jest.mock('@suite-native/device-mutex', () => ({
    requestPrioritizedDeviceAccess: async (callback: () => Promise<unknown>) => ({
        success: true,
        payload: await callback(),
    }),
}));

type State = ComposeSolanaStakingTransactionFeeLevelsThunkState &
    SignSolanaStakingTransactionThunkState &
    PushStakeTransactionThunkState & { messageSystem: MessageSystemState };

type Extra = ComposeSolanaStakingTransactionFeeLevelsThunkDeps &
    SignSolanaStakingTransactionThunkDeps &
    PushStakeTransactionThunkDeps;

type SolanaRuntime = typeof solanaRuntime;

type SolanaAccount = AccountWithNetworkType<'solana'>;

const STAKE_TYPE_BY_OPERATION: Record<SolanaStakingGoldenOperation, BaseStakeType> = {
    stake: 'stake',
    unstake: 'unstake',
    unstakeWithSplit: 'unstake',
    withdraw: 'claim',
};

const OPERATIONS: SolanaStakingGoldenOperation[] = [
    'stake',
    'unstake',
    'unstakeWithSplit',
    'withdraw',
];

const recorder = createSolanaStakingGoldenRecorder();

let mockConnection: SolanaStakingGoldenConnection = mockSolanaStakingGoldenConnection('none');

// The connection factory is recorded apart from the device and backend calls: its user agent
// carries the suite version, which the fixture must not pin.
const mockConnectionCalls: (string | undefined)[][] = [];

const mockSelectSolanaConnection = (url?: string, userAgent?: string) => {
    mockConnectionCalls.push([url, userAgent]);

    return mockConnection;
};

// The connection factory alone is replaced: the builders run on the scripted chain state.
jest.mock('@trezor/network-solana/runtime', () => ({
    __esModule: true,
    default: async () => ({
        ...(await jest.requireActual<SolanaRuntime>('@trezor/network-solana/runtime').default()),
        selectSolanaConnection: mockSelectSolanaConnection,
    }),
}));

const scriptBackend = (account: SolanaAccount) => {
    (TrezorBlockchain.estimateFee as jest.Mock).mockImplementation(
        recorder.record('estimateFee', {
            success: true,
            payload: { levels: [MOCK_SOLANA_STAKING_GOLDEN_RESPONSES.estimatedFee] },
        }),
    );
    (TrezorBlockchain.getAccountInfo as jest.Mock).mockImplementation(() =>
        Promise.resolve({
            success: true,
            payload: {
                descriptor: account.descriptor,
                balance: account.balance,
                availableBalance: account.availableBalance,
                empty: false,
                misc: account.misc,
            },
        }),
    );
    (TrezorBlockchain.pushTransaction as jest.Mock).mockImplementation(
        recorder.record('pushTransaction', {
            success: true,
            payload: { txid: MOCK_SOLANA_STAKING_GOLDEN_RESPONSES.txid },
        }),
    );
    (TrezorConnect.solanaSignTransaction as jest.Mock).mockImplementation(
        recorder.record('solanaSignTransaction', {
            success: true,
            payload: { signature: MOCK_SOLANA_STAKING_GOLDEN_RESPONSES.signature },
        }),
    );
};

const solSymbol = asNetworkSymbol('sol');

const buildStore = (account: SolanaAccount) =>
    createTestCompositionRoot<Extra, State>({
        extra: { actions: { onModalCancel: mockOnModalCancel() } },
        reducer: combineReducers({
            device: (): State['device'] => ({
                ...deviceInitialState,
                selectedDevice: mockSuiteDevice(MOCK_SOLANA_STAKING_GOLDEN_DEVICE),
            }),
            messageSystem: () => messageSystemInitialState,
            notifications: (): State['notifications'] => [],
            tokenDefinitions: (): State['tokenDefinitions'] => ({}),
            wallet: combineReducers({
                accounts: (): State['wallet']['accounts'] => [account],
                earnTransactions: earnTransactionsReducer,
                fees: (): State['wallet']['fees'] => ({
                    [solSymbol]: { status: 'loaded', data: MOCK_SOLANA_STAKING_GOLDEN_FEE_INFO },
                }),
                stellarContractTokens: () => stellarContractTokensInitialState,
                transactions: () => transactionsInitialState,
                blockchain: (): State['wallet']['blockchain'] => ({
                    ...blockchainInitialState,
                    [solSymbol]: {
                        ...blockchainInitialState[solSymbol],
                        ...MOCK_SOLANA_STAKING_GOLDEN_BACKEND,
                    },
                }),
                send: prepareSendFormReducer({
                    actionTypes: { storageLoad: mockActionType('storageLoad') },
                    reducers: { storageLoadFormDrafts: mockReducer() },
                }),
                settings: (): WalletSettings => ({
                    ...initialWalletSettingsState,
                    ...MOCK_SOLANA_STAKING_GOLDEN_SETTINGS,
                }),
            }),
        }),
        services: () => ({
            analytics: mockNativeAnalytics(),
            networks: { getAccountSyncInterval: mockGetAccountSyncInterval() },
            getIsWindowVisible: mockGetIsWindowVisible(),
            getTradedAccountKeys: mockGetTradedAccountKeys(),
        }),
    }).services.store;

const runLegacyMobileFlow = async (operation: SolanaStakingGoldenOperation) => {
    const stakeType = STAKE_TYPE_BY_OPERATION[operation];
    const account = mockSolanaStakingGoldenAccount(operation);
    const store = buildStore(account);

    mockConnection = mockSolanaStakingGoldenConnection(
        MOCK_SOLANA_STAKING_GOLDEN_SCENARIOS[operation],
    );
    scriptBackend(account);
    mockConnectionCalls.splice(0);

    // The hooks hand the compose the amount in SOL, the claim review the claimable amount.
    const composed = await store.dispatch(
        composeSolanaStakingTransactionFeeLevelsThunk({
            accountKey: account.key,
            stakeType,
            amount: formatNetworkAmount(MOCK_SOLANA_STAKING_GOLDEN_AMOUNTS[operation], solSymbol),
            source: WALLET_SDK_SOURCE_MOBILE,
        }),
    );
    const compose = recorder.take();
    const precomposedTransaction = isFulfilled(composed) ? composed.payload?.normal : undefined;

    if (!isFinalPrecomposedTransaction(precomposedTransaction)) {
        throw new Error(`The legacy ${operation} compose returned no final normal level.`);
    }

    const signed = await store.dispatch(
        signSolanaStakingTransactionThunk({
            accountKey: account.key,
            stakeType,
            precomposedTransaction,
        }),
    );
    const sign = recorder.take();

    const pushed = await store.dispatch(
        pushStakeTransactionThunk({
            accountKey: account.key,
            stakeType,
            isMevProtectionFeatureEnabled: true,
        }),
    );
    // The push also refreshes the account through the sync it dispatches; that is bookkeeping
    // the engine does on its own after a broadcast, so only the broadcast is recorded.
    const push = recorder.take().filter(({ method }) => method === 'pushTransaction');
    // The placeholder the push added once the backend took the transaction.
    const pendingTransactions = store
        .getActions()
        .filter(transactionsActions.addTransaction.match)
        .flatMap(({ payload }) =>
            payload.transactions.map(toSolanaStakingGoldenPendingTransaction),
        );

    return {
        isSigned: isFulfilled(signed),
        isPushed: isFulfilled(pushed),
        compose,
        sign,
        push,
        pendingTransactions,
        connections: mockConnectionCalls.slice(),
    };
};

describe('legacy mobile solana staking payloads', () => {
    beforeEach(() => {
        jest.useFakeTimers({ now: MOCK_SOLANA_STAKING_GOLDEN_NOW });
        jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    it.each(OPERATIONS)('composes, signs and pushes a %s as recorded', async operation => {
        const { isSigned, isPushed, compose, sign, push, pendingTransactions, connections } =
            await runLegacyMobileFlow(operation);
        const golden = mockSolanaStakingGoldenPayloads.mobile[operation];

        expect(pendingTransactions).toEqual([golden.pendingTransaction]);
        expect(isSigned).toBe(true);
        expect(isPushed).toBe(true);
        expect(compose).toEqual(golden.compose);
        expect(sign).toEqual(golden.sign);
        expect(push).toEqual(golden.push);
        // A connection per build: the draft and the rebuild of the compose, the rebuild of the sign.
        expect(connections).toEqual(
            Array.from({ length: 3 }, () => [
                MOCK_SOLANA_STAKING_GOLDEN_BACKEND.url,
                getSolanaStakingUserAgent(),
            ]),
        );
    });
});
