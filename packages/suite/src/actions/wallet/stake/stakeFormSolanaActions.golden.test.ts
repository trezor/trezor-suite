import { combineReducers } from '@reduxjs/toolkit';

import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { deviceInitialState } from '@suite-common/device';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { getNetwork } from '@suite-common/wallet-config';
import {
    type FetchAndUpdateAccountThunkDeps,
    type FetchAndUpdateAccountThunkState,
    addFakePendingSolanaStakeTxThunk,
    blockchainInitialState,
    getSolanaStakingUserAgent,
    initialWalletSettingsState,
    stellarContractTokensInitialState,
    transactionsActions,
    transactionsInitialState,
} from '@suite-common/wallet-core';
import type {
    AccountWithNetworkType,
    ComposeActionContext,
    StakeFormState,
    StakeType,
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
import { TrezorBlockchain } from '@trezor/blockchain-core';
import TrezorConnect from '@trezor/connect';
import { getStakeFormsDefaultValues } from '@trezor/network-ethereum-suite-common';
import {
    type PrecomposedLevels,
    isFinalPrecomposedTransaction,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import type * as solanaRuntime from '@trezor/network-solana/runtime';

import { composeTransactionThunk, signTransactionThunk } from './stakeFormSolanaActions';

// The desktop write path of the Solana delegation product, recorded as the oracle of the Solana
// kit: what the compose thunk asks the backend and what the sign thunk asks the device, on the
// P0.1 scenario accounts. The runtime builders run for real on a scripted RPC connection and a
// fixed clock; Connect and the blockchain are the shared manual mocks of the test utils, scripted
// here through the recorder. Removed with the legacy actions; the recordings stay in the fixture.
type State = FetchAndUpdateAccountThunkState;

type SolanaRuntime = typeof solanaRuntime;

type SolanaAccount = AccountWithNetworkType<'solana'>;

const STAKE_TYPE_BY_OPERATION: Record<SolanaStakingGoldenOperation, StakeType> = {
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

const scriptBackend = () => {
    (TrezorBlockchain.estimateFee as jest.Mock).mockImplementation(
        recorder.record('estimateFee', {
            success: true,
            payload: { levels: [MOCK_SOLANA_STAKING_GOLDEN_RESPONSES.estimatedFee] },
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
    createTestCompositionRoot<FetchAndUpdateAccountThunkDeps, State>({
        reducer: combineReducers({
            device: (): State['device'] => ({
                ...deviceInitialState,
                selectedDevice: mockSuiteDevice(MOCK_SOLANA_STAKING_GOLDEN_DEVICE),
            }),
            notifications: (): State['notifications'] => [],
            tokenDefinitions: (): State['tokenDefinitions'] => ({}),
            wallet: combineReducers({
                accounts: (): State['wallet']['accounts'] => [account],
                blockchain: (): State['wallet']['blockchain'] => ({
                    ...blockchainInitialState,
                    [solSymbol]: {
                        ...blockchainInitialState[solSymbol],
                        ...MOCK_SOLANA_STAKING_GOLDEN_BACKEND,
                    },
                }),
                stellarContractTokens: () => stellarContractTokensInitialState,
                transactions: () => transactionsInitialState,
                settings: (): WalletSettings => ({
                    ...initialWalletSettingsState,
                    ...MOCK_SOLANA_STAKING_GOLDEN_SETTINGS,
                }),
            }),
        }),
        services: () => ({
            analytics: mockDesktopAnalytics(),
            getTradedAccountKeys: mockGetTradedAccountKeys(),
        }),
    }).services.store;

const buildFormValues = (account: SolanaAccount, operation: SolanaStakingGoldenOperation) => {
    const stakeType = STAKE_TYPE_BY_OPERATION[operation];

    // The forms hold the amount in SOL and send it to the account's own descriptor; the claim form
    // fills in the claimable amount. The legacy defaults type their options loosely, so the form
    // values are cast as the forms do.
    return {
        ...getStakeFormsDefaultValues({
            address: account.descriptor,
            stakeType,
            amount: formatNetworkAmount(MOCK_SOLANA_STAKING_GOLDEN_AMOUNTS[operation], solSymbol),
        }),
        selectedFee: 'normal',
    } as StakeFormState;
};

const runLegacyDesktopFlow = async (operation: SolanaStakingGoldenOperation) => {
    const account = mockSolanaStakingGoldenAccount(operation);
    const formValues = buildFormValues(account, operation);
    const formState: ComposeActionContext = {
        account,
        network: getNetwork(account.symbol),
        feeInfo: MOCK_SOLANA_STAKING_GOLDEN_FEE_INFO,
    };
    const store = buildStore(account);

    mockConnection = mockSolanaStakingGoldenConnection(
        MOCK_SOLANA_STAKING_GOLDEN_SCENARIOS[operation],
    );
    scriptBackend();
    mockConnectionCalls.splice(0);

    const levels = (await store.dispatch(composeTransactionThunk(formValues, formState))) as
        PrecomposedLevels | undefined;
    const compose = recorder.take();
    const transactionInfo = levels?.normal;

    if (!isFinalPrecomposedTransaction(transactionInfo)) {
        throw new Error(`The legacy ${operation} compose returned no final normal level.`);
    }

    const signed = await store.dispatch(
        signTransactionThunk({ account, formValues, transactionInfo }),
    );
    const sign = recorder.take();

    if (!signed || !('serializedTx' in signed)) {
        throw new Error(`The legacy ${operation} sign returned no transaction.`);
    }

    // The placeholder stakeActions.ts adds once the push succeeded, from the reviewed level and
    // the meta of the signed transaction. The push itself is private to the review modal, so the
    // thunk it calls is dispatched alone.
    await store.dispatch(
        addFakePendingSolanaStakeTxThunk({
            precomposedTransaction: { ...transactionInfo, solanaTxMeta: signed.solanaTxMeta },
            stakeType: STAKE_TYPE_BY_OPERATION[operation],
            txid: MOCK_SOLANA_STAKING_GOLDEN_RESPONSES.txid,
            account,
        }),
    );
    const pendingTransactions = store
        .getActions()
        .filter(transactionsActions.addTransaction.match)
        .flatMap(({ payload }) =>
            payload.transactions.map(toSolanaStakingGoldenPendingTransaction),
        );

    return {
        signedTransaction: signed.serializedTx,
        compose,
        sign,
        pendingTransactions,
        connections: mockConnectionCalls.slice(),
    };
};

describe('legacy desktop solana staking payloads', () => {
    beforeEach(() => {
        jest.useFakeTimers({ legacyFakeTimers: false, now: MOCK_SOLANA_STAKING_GOLDEN_NOW });
        jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    it.each(OPERATIONS)('composes and signs a %s as recorded', async operation => {
        const { signedTransaction, compose, sign, pendingTransactions, connections } =
            await runLegacyDesktopFlow(operation);
        const golden = mockSolanaStakingGoldenPayloads.desktop[operation];

        expect(signedTransaction).toBe(golden.signedTransaction);
        expect(compose).toEqual(golden.compose);
        expect(sign).toEqual(golden.sign);
        expect(pendingTransactions).toEqual([golden.pendingTransaction]);
        // A connection per build: the draft and the rebuild of the compose, the rebuild of the sign.
        expect(connections).toEqual(
            Array.from({ length: 3 }, () => [
                MOCK_SOLANA_STAKING_GOLDEN_BACKEND.url,
                getSolanaStakingUserAgent(),
            ]),
        );
    });
});
