import { combineReducers, isFulfilled, isRejected } from '@reduxjs/toolkit';

import { deviceInitialState } from '@suite-common/device';
import { geolocationActions, geolocationReducer } from '@suite-common/geolocation';
import { mockGetAccountSyncInterval } from '@suite-common/networks/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    type YieldFlowToken,
    type YieldPositionAction,
    buildYieldDepositCalldata,
    buildYieldWithdrawCalldata,
    initialWalletSettingsState,
    selectYieldSession,
    selectYieldTxReview,
    synchronizeSentTransactionThunk,
    transactionsActions,
    yieldActions,
    yieldReducer,
} from '@suite-common/wallet-core';
import { mockResolvedYieldFlowData, mockYieldVault } from '@suite-common/wallet-core/mocks';
import { type Account, type FormState } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import TrezorConnect from '@trezor/connect';
import { asGetter } from '@trezor/dependency-injection';
import { asEvmAddress } from '@trezor/network-ethereum-suite-common';
import {
    type PrecomposedTransactionFinal,
    asAccountDescriptor,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type PushYieldActionReviewThunkDeps,
    type SignYieldActionReviewThunkState,
    pushYieldActionReviewThunk,
    signYieldActionReviewThunk,
} from './yieldTransactionThunks';
import { mockRestrictedEarnRegion } from '../../../mocks/mockRestrictedEarnRegion';

jest.mock('@trezor/connect', () => ({
    __esModule: true,
    ...jest.requireActual('@trezor/connect'),
    default: {
        ethereumSignTransaction: jest.fn(),
    },
}));
jest.mock('@trezor/blockchain-core', () => ({
    TrezorBlockchain: {
        pushTransaction: jest.fn().mockResolvedValue({
            success: true,
            payload: { txid: '0xpushedtxid' },
        }),
    },
}));

jest.mock('@suite-common/wallet-core', () => ({
    __esModule: true,
    ...jest.requireActual('@suite-common/wallet-core'),
    synchronizeSentTransactionThunk: jest.fn(params => ({
        type: 'test/synchronizeSentTransactionThunk',
        payload: params,
    })),
    selectIsMevProtectionEnabled: () => false,
}));

const FLOW_KEY = 'flow-key';
const OTHER_FLOW_KEY = 'other-flow-key';

const buildAccount = (descriptor: string) =>
    mockWalletAccount({
        symbol: asNetworkSymbol('eth'),
        descriptor: asAccountDescriptor(descriptor),
        path: "m/44'/60'/0'/0/0",
    });

const account = buildAccount('0xfffffffffffffffffffffffffffffffffffffffe');
const otherAccount = buildAccount('0xfffffffffffffffffffffffffffffffffffffffd');

const wethVaultToken = {
    networkSymbol: account.symbol,
    symbol: 'weth',
    decimals: 18,
    contractAddress: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
    balance: '1',
} satisfies YieldFlowToken;

const vault = mockYieldVault();
const { flowData } = mockResolvedYieldFlowData({
    account,
    token: wethVaultToken,
    vault: { ...vault, token: { ...vault.token, address: wethVaultToken.contractAddress } },
});
const ownerAddress = asEvmAddress(account.descriptor);
const depositData = buildYieldDepositCalldata({
    amount: '1',
    flowData,
    ownerAddress,
    receiverAddress: ownerAddress,
});
const depositTransaction = {
    from: account.descriptor,
    to: flowData.receiptToken.contractAddress,
    data: depositData,
    value: '0x0',
    nonce: 12,
    chainId: 1,
    gasLimit: '0x186a0',
    gasPrice: '0x2540be400',
};

const precomposedForm = {
    outputs: [],
    selectedFee: 'custom',
    feePerUnit: '20',
    feeLimit: '21000',
    options: ['broadcast', 'transactionData'],
    transactionData: '0x1234',
    isCoinControlEnabled: false,
    hasCoinControlBeenOpened: false,
    selectedUtxos: [],
} as unknown as FormState;

const precomposedTransaction = {
    type: 'final',
    fee: '420000000000000',
    feePerByte: '20',
    feeLimit: '21000',
    totalSpent: '420000000000000',
    bytes: 0,
    inputs: [],
    outputs: [{ address: '0x0000000000000000000000000000000000000001', amount: '0' }],
    outputsPermutation: [0],
} satisfies PrecomposedTransactionFinal;

const services = (): PushYieldActionReviewThunkDeps['services'] => ({
    analytics: mockNativeAnalytics(),
    getIsWindowVisible: asGetter(() => true),
    getTradedAccountKeys: asGetter(() => []),
    networks: {
        getAccountSyncInterval: mockGetAccountSyncInterval(),
    },
});

const pushTransactionMock = TrezorBlockchain.pushTransaction as jest.Mock;
const ethereumSignTransactionMock = TrezorConnect.ethereumSignTransaction as jest.Mock;
const synchronizeSentTransactionThunkMock = synchronizeSentTransactionThunk as unknown as jest.Mock;

const buildStore = (firmwarePatch = 4) => {
    const device: typeof deviceInitialState = {
        ...deviceInitialState,
        selectedDevice: mockSuiteDevice(
            {},
            { major_version: 2, minor_version: 12, patch_version: firmwarePatch },
        ),
    };

    return createTestCompositionRoot<
        PushYieldActionReviewThunkDeps,
        SignYieldActionReviewThunkState
    >({
        services,
        reducer: combineReducers({
            device: () => device,
            messageSystem: () => mockRestrictedEarnRegion.messageSystem,
            geolocation: geolocationReducer,
            wallet: combineReducers({
                settings: () => initialWalletSettingsState,
                stablecoinYield: yieldReducer,
            }),
        }),
    }).services.store;
};

type PrepareParams = {
    store: ReturnType<typeof buildStore>;
    flowKey: string;
} & YieldPositionAction;

const prepareActionReview = ({ store, ...params }: PrepareParams) => {
    store.dispatch(yieldActions.initSession(params));
    store.dispatch(
        yieldActions.storeActionReviewData({
            ...params,
            amount: '1',
            receiptAmount: '0.99',
            unsignedTransaction:
                params.flowType === 'deposit'
                    ? JSON.stringify(depositTransaction)
                    : JSON.stringify({
                          ...depositTransaction,
                          data: buildYieldWithdrawCalldata({
                              amount: '1',
                              flowData,
                              operation: params.operation,
                              ownerAddress,
                              receiverAddress: ownerAddress,
                          }),
                      }),
        }),
    );
};

const storeSignedTransaction = ({ store, ...params }: PrepareParams) => {
    store.dispatch(
        yieldActions.storePrecomposedTransaction({
            precomposedTx: precomposedTransaction,
            precomposedForm,
            accountKey: account.key,
            flowKey: params.flowKey,
            flowType: params.flowType,
            withdrawOperation: params.flowType === 'withdraw' ? params.operation : undefined,
        }),
    );
    store.dispatch(
        yieldActions.storeSignedTransaction({
            serializedTx: {
                tx: '0xsignedtx',
                symbol: account.symbol,
            },
        }),
    );
};

type DispatchPushParams = PrepareParams & { flowAccount?: Account };

const dispatchPush = async ({ store, flowAccount = account, ...params }: DispatchPushParams) => {
    const action = await store.dispatch(
        pushYieldActionReviewThunk({
            flowData: { ...flowData, account: flowAccount },
            ...params,
        }) as any,
    );

    if (isFulfilled(action)) return { ok: true as const, txid: action.payload.txid };
    if (isRejected(action)) return { ok: false as const, error: action.payload };

    throw new Error('Unexpected dispatch outcome.');
};

const signDeposit = (store: ReturnType<typeof buildStore>) =>
    store.dispatch(
        signYieldActionReviewThunk({ flowData, flowKey: FLOW_KEY, flowType: 'deposit' }),
    );

beforeEach(() => {
    ethereumSignTransactionMock.mockReset();
});

describe('pushYieldActionReviewThunk', () => {
    beforeEach(() => {
        jest.spyOn(Date, 'now').mockReturnValue(1234567890);
        pushTransactionMock.mockClear();
        synchronizeSentTransactionThunkMock.mockClear();
        pushTransactionMock.mockResolvedValue({
            success: true,
            payload: { txid: '0xpushedtxid' },
        });
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it.each(
        (['deposit', 'withdraw', 'redeem'] as const).flatMap(transactionType =>
            [true, false].map(success => ({ transactionType, success })),
        ),
    )(
        'registers the $transactionType broadcast outcome (success: $success)',
        async ({ transactionType, success }) => {
            const review: YieldPositionAction =
                transactionType === 'deposit'
                    ? { flowType: 'deposit' }
                    : { flowType: 'withdraw', operation: transactionType };
            const store = buildStore();
            prepareActionReview({ store, ...review, flowKey: FLOW_KEY });
            storeSignedTransaction({ store, ...review, flowKey: FLOW_KEY });
            pushTransactionMock.mockResolvedValue(
                success
                    ? { success: true, payload: { txid: 'status-txid' } }
                    : { success: false, error: { message: 'backend-private-details' } },
            );
            await dispatchPush({ store, ...review, flowKey: FLOW_KEY });
            const outcomes = store
                .getActions()
                .filter(transactionsActions.transactionBroadcastStatus.match);
            expect(outcomes.map(action => action.payload)).toEqual([
                {
                    account,
                    flow: `yield-${transactionType}`,
                    ...(success ? { status: 'success', txid: 'status-txid' } : { status: 'error' }),
                },
            ]);
        },
    );

    it('signs the reviewed deposit and broadcasts the signed bytes only on confirmation', async () => {
        const store = buildStore();
        prepareActionReview({ store, flowType: 'deposit', flowKey: FLOW_KEY });
        ethereumSignTransactionMock.mockResolvedValueOnce({
            success: true,
            payload: { serializedTx: '0xdeadbeef' },
        });

        await signDeposit(store).unwrap();

        expect(ethereumSignTransactionMock).toHaveBeenCalledWith(
            expect.objectContaining({
                path: account.path,
                transaction: expect.objectContaining({
                    to: depositTransaction.to,
                    data: depositData,
                    chainId: 1,
                    gasLimit: depositTransaction.gasLimit,
                    gasPrice: depositTransaction.gasPrice,
                    nonce: '0xc',
                    value: '0x0',
                }),
            }),
        );
        expect(pushTransactionMock).not.toHaveBeenCalled();

        const result = await dispatchPush({ store, flowType: 'deposit', flowKey: FLOW_KEY });

        expect(result).toEqual({ ok: true, txid: '0xpushedtxid' });
        expect(pushTransactionMock).toHaveBeenCalledTimes(1);
        expect(pushTransactionMock).toHaveBeenCalledWith({
            tx: '0xdeadbeef',
            coin: account.symbol,
            identity: account.deviceState,
            disableAlternativeRPC: true,
        });
        expect(synchronizeSentTransactionThunkMock).toHaveBeenCalledWith({
            selectedAccount: account,
            precomposedTransaction: expect.objectContaining({
                outputs: [{ address: depositTransaction.to, amount: '1000000000000000000' }],
            }),
            precomposedForm: expect.objectContaining({ transactionData: depositData }),
            txid: '0xpushedtxid',
        });

        const state = store.getState();
        const session = selectYieldSession(state, 'deposit', FLOW_KEY);

        expect(session.action.pendingTransaction).toMatchObject({
            type: 'deposit',
            txid: '0xpushedtxid',
            amount: '1',
            fee: '1000000000000000',
            submittedAt: 1234567890,
        });
        expect(selectYieldTxReview(state).serializedTx).toBeUndefined();
    });

    it('rejects the push when the signed tx belongs to a different account', async () => {
        const store = buildStore();
        prepareActionReview({ store, flowType: 'deposit', flowKey: FLOW_KEY });
        storeSignedTransaction({ store, flowType: 'deposit', flowKey: FLOW_KEY });

        const result = await dispatchPush({
            store,
            flowType: 'deposit',
            flowKey: FLOW_KEY,
            flowAccount: otherAccount,
        });

        expect(result).toEqual({
            ok: false,
            error: { error: 'push-transaction-failed', message: 'Transaction not found.' },
        });
        expect(pushTransactionMock).not.toHaveBeenCalled();
    });

    it('rejects the withdraw push when the signed tx belongs to a deposit flow', async () => {
        const store = buildStore();
        prepareActionReview({ store, flowType: 'deposit', flowKey: FLOW_KEY });
        storeSignedTransaction({ store, flowType: 'deposit', flowKey: FLOW_KEY });
        prepareActionReview({
            store,
            flowType: 'withdraw',
            operation: 'withdraw',
            flowKey: FLOW_KEY,
        });

        const result = await dispatchPush({
            store,
            flowType: 'withdraw',
            operation: 'withdraw',
            flowKey: FLOW_KEY,
        });

        expect(result).toEqual({
            ok: false,
            error: { error: 'push-transaction-failed', message: 'Transaction not found.' },
        });
        expect(pushTransactionMock).not.toHaveBeenCalled();
    });

    it('rejects a signed asset withdrawal when the current review redeems shares', async () => {
        const store = buildStore();
        const session = { store, flowType: 'withdraw', flowKey: FLOW_KEY } as const;
        storeSignedTransaction({ ...session, operation: 'withdraw' });
        prepareActionReview({ ...session, operation: 'redeem' });

        const result = await dispatchPush({ ...session, operation: 'redeem' });

        expect(result).toEqual({
            ok: false,
            error: { error: 'push-transaction-failed', message: 'Transaction not found.' },
        });
        expect(pushTransactionMock).not.toHaveBeenCalled();
    });

    it('rejects the push when the signed tx belongs to a different flow key', async () => {
        const store = buildStore();
        prepareActionReview({ store, flowType: 'deposit', flowKey: FLOW_KEY });
        storeSignedTransaction({ store, flowType: 'deposit', flowKey: FLOW_KEY });
        prepareActionReview({ store, flowType: 'deposit', flowKey: OTHER_FLOW_KEY });

        const result = await dispatchPush({ store, flowType: 'deposit', flowKey: OTHER_FLOW_KEY });

        expect(result).toEqual({
            ok: false,
            error: { error: 'push-transaction-failed', message: 'Transaction not found.' },
        });
        expect(pushTransactionMock).not.toHaveBeenCalled();
    });
});

describe('signYieldActionReviewThunk', () => {
    it('blocks a deposit prepared before a region restriction while still allowing redemption', async () => {
        const store = buildStore();
        prepareActionReview({ store, flowType: 'deposit', flowKey: FLOW_KEY });
        store.dispatch(geolocationActions.setCountryCode('GB'));

        await expect(signDeposit(store).unwrap()).rejects.toMatchObject({
            error: 'earn-region-restricted',
        });
        expect(ethereumSignTransactionMock).not.toHaveBeenCalled();

        const exit = { flowType: 'withdraw', operation: 'redeem', flowKey: FLOW_KEY } as const;
        prepareActionReview({ store, ...exit });
        ethereumSignTransactionMock.mockResolvedValueOnce({
            success: true,
            payload: { serializedTx: '0xdeadbeef' },
        });
        await store.dispatch(signYieldActionReviewThunk({ flowData, ...exit })).unwrap();
        expect(ethereumSignTransactionMock).toHaveBeenCalledTimes(1);
    });

    it('discards a late signature if the same flow already has a newer signed review', async () => {
        const store = buildStore();
        const review = { store, flowType: 'deposit', flowKey: FLOW_KEY } as const;
        prepareActionReview(review);
        ethereumSignTransactionMock.mockImplementationOnce(() => {
            storeSignedTransaction(review);

            return Promise.resolve({ success: true, payload: { serializedTx: '0xstale' } });
        });

        await expect(signDeposit(store).unwrap()).rejects.toEqual({
            error: 'sign-transaction-failed',
            message: 'tx-cancelled',
        });
        expect(selectYieldTxReview(store.getState()).serializedTx?.tx).toBe('0xsignedtx');
    });

    it('rejects a wrapped-native vault deposit on firmware below 2.12.4 without signing on the device', async () => {
        const store = buildStore(3);
        prepareActionReview({ store, flowType: 'deposit', flowKey: FLOW_KEY });

        await expect(signDeposit(store).unwrap()).rejects.toMatchObject({
            error: 'sign-transaction-failed',
            message: 'Firmware does not support this yield action.',
        });
        expect(ethereumSignTransactionMock).not.toHaveBeenCalled();
    });
});
