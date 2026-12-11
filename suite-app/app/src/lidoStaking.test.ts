import { combineReducers } from '@reduxjs/toolkit';

import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { deviceInitialState } from '@suite-common/device';
import {
    type BroadcastStakingStepThunkDeps,
    type BroadcastStakingStepThunkState,
    type StakingSessionKey,
    broadcastStakingStepThunk,
    composeStakingStepThunk,
    createStakingCompositionRoot,
    getStakingCurrentStep,
    planStakingOperationThunk,
    selectStakingAccountAmountStakedElsewhere,
    selectStakingPosition,
    selectStakingSession,
    signStakingStepThunk,
    stakingReducer,
    syncAllStakingPositionsThunk,
} from '@suite-common/earn-staking';
import { mockStakingDeviceAccess, mockStakingQueryClient } from '@suite-common/earn-staking/mocks';
import {
    type StakingOperationOptions,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import { mockStakingErrorReporter } from '@suite-common/earn-staking-common/mocks';
// eslint-disable-next-line @typescript-eslint/no-restricted-imports -- this test runs the real Lido product beside the real core, as the app wires them, which only the app package may import together
import {
    type StakingProductsCompositionRootDeps,
    type StakingProductsConnectMethod,
    createStakingProductsCompositionRoot,
    stakingProviders,
} from '@suite-common/earn-staking-products';
import { messageSystemInitialState } from '@suite-common/message-system';
import { commonQueryKeys } from '@suite-common/react-query';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    type EarnTransactionsRootState,
    blockchainInitialState,
    earnTransactionsReducer,
    initialWalletSettingsState,
    prepareTransactionsReducer,
    selectTrackedEarnTransaction,
    selectTransactionByAccountKeyAndTxid,
    stellarContractTokensInitialState,
    transactionsActions,
} from '@suite-common/wallet-core';
import type { Account, FeesState } from '@suite-common/wallet-types';
import {
    MOCK_ETHEREUM_STAKING_GOLDEN_FEE_INFO,
    MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES,
    mockEthereumStakingAccount,
    mockGetTradedAccountKeys,
} from '@suite-common/wallet-types/mocks';
import type { GetTrezorConnect } from '@trezor/connect';
import { createMockDeps, mock, mockNotExpected } from '@trezor/dependency-injection';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';
import { ok } from '@trezor/type-utils';

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    fetchAndUpdateAccountThunk: jest.fn(() => () => Promise.resolve()),
}));

type StakingConnect = ReturnType<GetTrezorConnect<StakingProductsConnectMethod>>;

const STETH_CONTRACT = '0xae7ab96520de3a18e5e111b5eaab095312d7fe84';
const WITHDRAWAL_QUEUE = '0x889edc2edab5f40e902b864ad4d7ade8e412f9b1';
const WSTETH_CONTRACT = '0x7f39c581f595b53c5cb19bd0b3f8da6c935e2ca0';

const amount = stakingAmountSchema.parse('1000000000000000000');
const estimatedGasLimit = 300_000;
const account = mockEthereumStakingAccount('none', {
    descriptor: '0x1111111111111111111111111111111111111111' as Account['descriptor'],
    tokens: [
        {
            standard: 'ERC20',
            contract: WSTETH_CONTRACT,
            symbol: 'wstETH',
            name: 'Wrapped liquid staked Ether 2.0',
            decimals: 18,
            balance: '2',
        },
    ],
});

const selectedDevice = mockSuiteDevice({
    connected: true,
    available: true,
    state: { staticSessionId: account.deviceState },
});

const fees: FeesState = {
    [account.symbol]: {
        status: 'loaded',
        data: {
            ...MOCK_ETHEREUM_STAKING_GOLDEN_FEE_INFO,
            levels: [{ label: 'normal', feePerUnit: '20000000000', feeLimit: '21000', blocks: 2 }],
        },
    },
};

const word = (value: bigint) => value.toString(16).padStart(64, '0');
const contractResult = (value: bigint) => Promise.resolve(ok({ data: `0x${word(value)}` }));

beforeEach(() => {
    jest.useFakeTimers();
});

afterEach(() => {
    jest.useRealTimers();
});

const createStore = async () => {
    const queryClient = mockStakingQueryClient();
    const fetchWithdrawalBalances = mock(() =>
        Promise.resolve({ unstaking: '5', withdrawable: '7' }),
    );
    const chain = { allowance: 0n, nonce: 7 };
    const connect = createMockDeps<StakingConnect>({
        ethereumSignTransaction: () =>
            Promise.resolve(
                ok({
                    v: '0x0',
                    r: '0x1',
                    s: '0x2',
                    serializedTx: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.serializedTx,
                }),
            ),
        solanaSignTransaction: null,
        cardanoComposeTransaction: null,
        cardanoSignTransaction: null,
        tronComposeTransaction: null,
        tronSignTransaction: null,
    });

    const deps: StakingProductsCompositionRootDeps = {
        queryClient,
        getTrezorConnect: () => connect,
        getTrezorBlockchain: () => ({
            estimateFee: () =>
                Promise.resolve(
                    ok({
                        ...MOCK_ETHEREUM_STAKING_GOLDEN_FEE_INFO,
                        levels: [
                            { feePerUnit: '20000000000', feeLimit: estimatedGasLimit.toString() },
                        ],
                    }),
                ),
            evmRpcCall: ({ to, data }) => {
                if (to === STETH_CONTRACT) return contractResult(BigInt(amount));
                if (to === WITHDRAWAL_QUEUE) return contractResult(0n);
                const allowance = `0xdd62ed3e${word(BigInt(account.descriptor))}${word(BigInt(WITHDRAWAL_QUEUE))}`;
                if (to === WSTETH_CONTRACT && data === allowance)
                    return contractResult(chain.allowance);

                throw new Error('Unexpected Lido contract read.');
            },
            getAccountInfo: () =>
                Promise.resolve(
                    ok({
                        ...account,
                        misc: { ...account.misc, confirmedNonce: String(chain.nonce) },
                    }),
                ),
            pushTransaction: () => Promise.resolve(ok({ txid: `0x${word(BigInt(chain.nonce))}` })),
            getInfo: mockNotExpected('getInfo'),
        }),
        getBlockchainUrl: mockNotExpected('getBlockchainUrl'),
        platform: 'desktop',
        errorReporter: mockStakingErrorReporter(),
        lido: {
            fetch: mockNotExpected('fetch'),
            fetchWithdrawalBalances,
        },
    };
    const adapters = createStakingProductsCompositionRoot(deps);
    const lido = adapters.find(({ descriptor }) => descriptor.providerId === 'lido');

    if (lido === undefined) throw new Error('The Lido product is not registered');

    queryClient.setQueryData(commonQueryKeys.stakingProductInfo(lido.descriptor.id), {
        rate: 2.9,
        entryPeriodDays: 0,
        exitPeriodDays: 5,
        rewardPeriodDays: 1,
        nextRewardAt: null,
        liquidTokenValue: '1250000000000000000',
        targets: [],
    });

    const { services } = createTestCompositionRoot<
        BroadcastStakingStepThunkDeps,
        BroadcastStakingStepThunkState & EarnTransactionsRootState
    >({
        reducer: {
            earn: combineReducers({ staking: stakingReducer }),
            wallet: combineReducers({
                accounts: (state: Account[] = [account]) => state,
                blockchain: (state = blockchainInitialState) => state,
                earnTransactions: earnTransactionsReducer,
                fees: (state = fees) => state,
                stellarContractTokens: (state = stellarContractTokensInitialState) => state,
                transactions: prepareTransactionsReducer({
                    actionTypes: { storageLoad: mockActionType('storageLoad') },
                    reducers: { storageLoadTransactions: mockReducer() },
                }),
                settings: (state = initialWalletSettingsState) => state,
            }),
            device: (state = { ...deviceInitialState, selectedDevice }) => state,
            notifications: (state = []) => state,
            tokenDefinitions: (state = {}) => state,
            messageSystem: (state = messageSystemInitialState) => state,
        },
        services: store => ({
            queryClient,
            analytics: mockDesktopAnalytics(),
            getTradedAccountKeys: mockGetTradedAccountKeys(),
            staking: createStakingCompositionRoot({
                platform: 'desktop',
                adapters,
                providers: stakingProviders,
                deviceAccess: mockStakingDeviceAccess(),
                dispatch: store.dispatch,
            }),
        }),
    });

    services.staking.loadStakingProducts();
    await services.store.dispatch(syncAllStakingPositionsThunk());

    const { store } = services;
    const productId = lido.descriptor.id;

    const plan = (operation: 'stake' | 'unstake', options: StakingOperationOptions = {}) =>
        store
            .dispatch(
                planStakingOperationThunk({
                    accountKey: account.key,
                    productId,
                    operation,
                    amount,
                    options,
                }),
            )
            .unwrap();

    const sendStep = async (sessionKey: StakingSessionKey) => {
        await store.dispatch(composeStakingStepThunk({ sessionKey })).unwrap();
        const session = selectStakingSession(store.getState(), sessionKey);
        const step = session && getStakingCurrentStep(session);
        if (!session || step?.status !== 'composed') throw new Error('No composed Lido step.');

        const signed = await store.dispatch(
            signStakingStepThunk({
                sessionKey,
                sessionId: session.id,
                stepId: step.id,
                quoteId: step.quoteId,
                feeLevel: 'normal',
            }),
        );
        if (!signStakingStepThunk.fulfilled.match(signed)) throw new Error('Signing failed.');

        const { txid } = await store
            .dispatch(broadcastStakingStepThunk({ sessionKey, attempt: signed.meta.attempt }))
            .unwrap();

        const transaction = selectTransactionByAccountKeyAndTxid(
            store.getState(),
            account.key,
            txid,
        );
        if (!transaction) throw new Error('Missing pending Lido transaction.');

        return {
            pending: transaction,
            signedTx: connect.ethereumSignTransaction.mock.calls.at(-1)?.[0].transaction,
        };
    };

    return { store, productId, chain, fetchWithdrawalBalances, plan, sendStep };
};

it('registers the Lido product and syncs its position with the withdrawal queue', async () => {
    const { store, productId, fetchWithdrawalBalances } = await createStore();
    const position = selectStakingPosition(store.getState(), account.key, productId);

    expect(fetchWithdrawalBalances).toHaveBeenCalledTimes(1);
    expect(selectStakingAccountAmountStakedElsewhere(store.getState(), account.key)).toBe('0');
    expect(position).toMatchObject({
        status: 'active',
        balances: {
            staked: '2500000000000000000',
            pending: '0',
            unstaking: '5',
            withdrawable: '7',
            rewards: '0',
        },
        details: {
            kind: 'liquid-token',
            contract: WSTETH_CONTRACT,
            balance: '2000000000000000000',
        },
    });

    // Finalization changes the queue without a transaction or an account update.
    fetchWithdrawalBalances.mockResolvedValue({ unstaking: '0', withdrawable: '12' });
    await jest.advanceTimersByTimeAsync(5 * 60 * 1000);

    expect(selectStakingPosition(store.getState(), account.key, productId)).toMatchObject({
        balances: { unstaking: '0', withdrawable: '12' },
        revalidateAt: null,
    });
});

it('sends ETH to the referral staker and records a pending stake', async () => {
    const { store, plan, sendStep } = await createStore();
    const sessionKey = await plan('stake');

    const { pending, signedTx } = await sendStep(sessionKey);

    expect(signedTx).toMatchObject({
        to: '0xa88f0329c2c4ce51ba3fc619bbf44efe7120dd0d',
        value: '0xde0b6b3a7640000',
        gasLimit: `0x${estimatedGasLimit.toString(16)}`,
        data: `0x946fe3e8${word(0n)}`,
        chainId: 1,
    });
    expect(pending.amount).toBe(amount);
    expect(selectStakingSession(store.getState(), sessionKey)?.steps).toMatchObject([
        { kind: 'stake', status: 'awaiting', txid: pending.txid },
    ]);
});

it('waits for the exact wstETH approval to be mined before requesting a withdrawal for its owner', async () => {
    const { store, plan, sendStep, chain } = await createStore();
    const sessionKey = await plan('unstake', { allowance: '0', wstETHAmounts: [amount] });

    const { pending: approval, signedTx: signedApproval } = await sendStep(sessionKey);
    if (!approval.ethereumSpecific) throw new Error('Missing approval.');

    expect(selectTrackedEarnTransaction(store.getState(), account.key, approval.txid)?.flow).toBe(
        'approve',
    );
    expect(signedApproval).toMatchObject({
        to: WSTETH_CONTRACT,
        value: '0x0',
        data: `0x095ea7b3${word(BigInt(WITHDRAWAL_QUEUE))}${word(BigInt(amount))}`,
    });
    await expect(store.dispatch(composeStakingStepThunk({ sessionKey })).unwrap()).rejects.toBe(
        'step-not-ready',
    );

    chain.allowance = BigInt(amount);
    chain.nonce += 1;
    store.dispatch(
        transactionsActions.addTransaction({
            account,
            transactions: [
                {
                    ...approval,
                    blockHeight: 21_000_001,
                    ethereumSpecific: { ...approval.ethereumSpecific, status: 1 },
                },
            ],
        }),
    );
    await jest.advanceTimersByTimeAsync(12_000);

    const { pending: request, signedTx: signedRequest } = await sendStep(sessionKey);

    expect(selectTrackedEarnTransaction(store.getState(), account.key, request.txid)?.flow).toBe(
        'unstake',
    );
    expect(signedRequest).toMatchObject({
        to: WITHDRAWAL_QUEUE,
        value: '0x0',
        nonce: '0x8',
        data: `0x19aa6257${[64n, BigInt(account.descriptor), 1n, BigInt(amount)].map(word).join('')}`,
    });
    expect(request).toMatchObject({
        amount: '0',
        targets: [],
        tokens: [{ type: 'sent', amount, contract: WSTETH_CONTRACT, to: WITHDRAWAL_QUEUE }],
    });
    expect(selectStakingSession(store.getState(), sessionKey)?.steps).toMatchObject([
        { kind: 'approve', status: 'done', txid: approval.txid },
        { kind: 'unstake', status: 'awaiting', txid: request.txid },
    ]);
});
