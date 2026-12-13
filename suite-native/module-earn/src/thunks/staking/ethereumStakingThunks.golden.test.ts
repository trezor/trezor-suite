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
import { getNetwork } from '@suite-common/wallet-config';
import {
    type ComposeSendFormTransactionFeeLevelsThunkState,
    type PushSendFormTransactionThunkState,
    type PushStakeTransactionThunkDeps,
    WALLET_SDK_SOURCE_MOBILE,
    blockchainInitialState,
    composeSendFormTransactionFeeLevelsThunk,
    earnTransactionsReducer,
    feesInitialState,
    initialWalletSettingsState,
    prepareSendFormReducer,
    pushStakeTransactionThunk,
    stellarContractTokensInitialState,
    transactionsInitialState,
} from '@suite-common/wallet-core';
import type {
    AccountWithNetworkType,
    BaseStakeType,
    FormState,
    WalletSettings,
} from '@suite-common/wallet-types';
import {
    type EthereumStakingGoldenOperation,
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
import { getFormDraftKey } from '@suite-common/wallet-utils';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import TrezorConnect from '@trezor/connect';
import {
    UNSTAKE_INTERCHANGES,
    buildClaimWithdrawRequestData,
    buildStakeData,
    buildUnstakeData,
    fromWei,
    getEthereumStakingAddressByType,
} from '@trezor/network-ethereum-suite-common';
import { isFinalPrecomposedTransaction } from '@trezor/network-module-suite-common-types';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';

import {
    type SignEthereumStakingTransactionThunkDeps,
    type SignEthereumStakingTransactionThunkState,
    signEthereumStakingTransactionThunk,
} from './ethereumStakingThunks';
import { buildEarnComposeFormState } from '../../utils/earn/utils';

// The mobile write path of the Ethereum pooled product, recorded as the oracle of the EVM kit:
// what the shared fee-level compose asks the backend, what the sign thunk asks the backend and
// the device, and what the push sends, on the Ethereum staking scenario accounts. Removed with the legacy
// thunks; the recordings stay in the fixture.
jest.mock('@trezor/connect', () => ({
    __esModule: true,
    ...jest.requireActual('@trezor/connect'),
    default: { ethereumSignTransaction: jest.fn() },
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

type State = ComposeSendFormTransactionFeeLevelsThunkState &
    SignEthereumStakingTransactionThunkState &
    PushSendFormTransactionThunkState & { messageSystem: MessageSystemState };

type Extra = PushStakeTransactionThunkDeps & SignEthereumStakingTransactionThunkDeps;

type EthereumAccount = AccountWithNetworkType<'ethereum'>;

const STAKE_TYPE_BY_OPERATION: Record<EthereumStakingGoldenOperation, BaseStakeType> = {
    stake: 'stake',
    unstake: 'unstake',
    withdraw: 'claim',
};

const OPERATIONS: EthereumStakingGoldenOperation[] = ['stake', 'unstake', 'withdraw'];

const recorder = createEthereumStakingGoldenRecorder();

const scriptBackend = (account: EthereumAccount) => {
    (TrezorBlockchain.estimateFee as jest.Mock).mockImplementation(
        recorder.record('estimateFee', {
            success: true,
            payload: {
                levels: [{ feeLimit: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.estimatedGasLimit }],
            },
        }),
    );
    (TrezorBlockchain.getAccountInfo as jest.Mock).mockImplementation(
        recorder.record('getAccountInfo', {
            success: true,
            payload: {
                descriptor: account.descriptor,
                balance: account.balance,
                availableBalance: account.availableBalance,
                empty: false,
                misc: {
                    nonce: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.confirmedNonce,
                    confirmedNonce: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.confirmedNonce,
                    stakingPools: account.misc?.stakingPools,
                },
            },
        }),
    );
    (TrezorBlockchain.pushTransaction as jest.Mock).mockImplementation(
        recorder.record('pushTransaction', {
            success: true,
            payload: { txid: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.txid },
        }),
    );
    (TrezorConnect.ethereumSignTransaction as jest.Mock).mockImplementation(
        recorder.record('ethereumSignTransaction', {
            success: true,
            payload: { serializedTx: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.serializedTx },
        }),
    );
};

// The compose form state the staking hooks and the claim review screen build, which the fee
// hook saves as the draft the sign thunk reads.
const buildComposeFormState = (
    account: EthereumAccount,
    operation: EthereumStakingGoldenOperation,
): FormState => {
    const address = getEthereumStakingAddressByType(
        account.symbol,
        STAKE_TYPE_BY_OPERATION[operation],
    );
    const amount = MOCK_ETHEREUM_STAKING_GOLDEN_AMOUNTS[operation];

    switch (operation) {
        case 'stake':
            return buildEarnComposeFormState(
                address,
                fromWei(amount).toEther(),
                buildStakeData(WALLET_SDK_SOURCE_MOBILE),
            );
        case 'unstake':
            return buildEarnComposeFormState(
                address,
                '0',
                buildUnstakeData(amount, UNSTAKE_INTERCHANGES, WALLET_SDK_SOURCE_MOBILE),
            );
        case 'withdraw':
            return buildEarnComposeFormState(address, '0', buildClaimWithdrawRequestData());
    }
};

const buildStore = (account: EthereumAccount, formDrafts: Record<string, FormState>) =>
    createTestCompositionRoot<Extra, State>({
        extra: { actions: { onModalCancel: mockOnModalCancel() } },
        reducer: combineReducers({
            device: (): State['device'] => ({
                ...deviceInitialState,
                selectedDevice: mockSuiteDevice(MOCK_ETHEREUM_STAKING_GOLDEN_DEVICE),
            }),
            messageSystem: () => messageSystemInitialState,
            notifications: (): State['notifications'] => [],
            tokenDefinitions: (): State['tokenDefinitions'] => ({}),
            wallet: combineReducers({
                accounts: (): State['wallet']['accounts'] => [account],
                earnTransactions: earnTransactionsReducer,
                fees: () => feesInitialState,
                stellarContractTokens: () => stellarContractTokensInitialState,
                transactions: () => transactionsInitialState,
                formDrafts: (): State['wallet']['formDrafts'] => formDrafts,
                blockchain: () => blockchainInitialState,
                send: prepareSendFormReducer({
                    actionTypes: { storageLoad: mockActionType('storageLoad') },
                    reducers: { storageLoadFormDrafts: mockReducer() },
                }),
                settings: (): WalletSettings => ({
                    ...initialWalletSettingsState,
                    ...MOCK_ETHEREUM_STAKING_GOLDEN_SETTINGS,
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

const runLegacyMobileFlow = async (operation: EthereumStakingGoldenOperation) => {
    const stakeType = STAKE_TYPE_BY_OPERATION[operation];
    const account = mockEthereumStakingAccount(MOCK_ETHEREUM_STAKING_GOLDEN_SCENARIOS[operation]);
    const formState = buildComposeFormState(account, operation);
    const store = buildStore(account, { [getFormDraftKey(stakeType, account.key)]: formState });

    scriptBackend(account);

    const composed = await store.dispatch(
        composeSendFormTransactionFeeLevelsThunk({
            formState,
            composeContext: {
                account,
                feeInfo: MOCK_ETHEREUM_STAKING_GOLDEN_FEE_INFO,
                network: getNetwork(account.symbol),
            },
        }),
    );
    const compose = recorder.take();
    const precomposedTransaction = isFulfilled(composed) ? composed.payload.normal : undefined;

    if (!isFinalPrecomposedTransaction(precomposedTransaction)) {
        throw new Error(`The legacy ${operation} compose returned no final normal level.`);
    }

    const signed = await store.dispatch(
        signEthereumStakingTransactionThunk({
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

    return { isSigned: isFulfilled(signed), isPushed: isFulfilled(pushed), compose, sign, push };
};

describe('legacy mobile ethereum staking payloads', () => {
    beforeEach(() => {
        jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it.each(OPERATIONS)('composes, signs and pushes a %s as recorded', async operation => {
        const { isSigned, isPushed, compose, sign, push } = await runLegacyMobileFlow(operation);

        expect(isSigned).toBe(true);
        expect(isPushed).toBe(true);
        expect(compose).toEqual(mockEthereumStakingGoldenPayloads.mobile[operation].compose);
        expect(sign).toEqual(mockEthereumStakingGoldenPayloads.mobile[operation].sign);
        expect(push).toEqual(mockEthereumStakingGoldenPayloads.mobile[operation].push);
    });
});
