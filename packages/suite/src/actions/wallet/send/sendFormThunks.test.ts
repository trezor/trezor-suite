import { events } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { closeModal } from '@suite/modal';
import { mockGetAccountSyncInterval } from '@suite-common/networks/mocks';
import { mockMigrateSuiteSyncLabelsForRbfTransaction } from '@suite-common/suite-rbf-labels-migrations-types/mocks';
import { mockSuiteSync } from '@suite-common/suite-sync/mocks';
import { mockGetIsWindowVisible } from '@suite-common/suite-types/mocks';
import {
    type SerializedTx,
    type SignTransactionTimeoutError,
    type pushSendFormTransactionThunk,
    sendFormActions,
    transactionsActions,
} from '@suite-common/wallet-core';
import { type Account, type FormState } from '@suite-common/wallet-types';
import { mockGetTradedAccountKeys, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asGetter, mock } from '@trezor/dependency-injection';
import {
    type PrecomposedTransactionFinal,
    type SignTransactionError,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import {
    type SignAndPushSendFormTransactionThunkDeps,
    type SignAndPushSendFormTransactionThunkState,
    signAndPushSendFormTransactionThunk,
} from './sendFormThunks';

const mockEnhanceTransaction = jest.fn();
const mockSignTransaction = jest.fn();
const mockOpenReview = jest.fn();
let mockIsYieldTransaction = true;
let mockApprovalType: 'approve' | 'revoke' = 'approve';
let mockPushSuccess = false;
let mockDevicePath = 'test-device';
let mockSignedTransaction: SerializedTx | undefined;
let mockIsMevProtectionEnabled = false;
let mockIsMevRelayAvailable = true;
const mockPushTransaction =
    mock<(params: Parameters<typeof pushSendFormTransactionThunk>[0]) => void>();

jest.mock('@suite/metadata', () => ({
    ...jest.requireActual('@suite/metadata'),
    selectMetadataEnabled: () => false,
}));
jest.mock('@suite-common/suite-sync', () => ({
    ...jest.requireActual('@suite-common/suite-sync'),
    selectIsSuiteSyncEnabled: () => false,
}));
jest.mock('@suite-common/mev', () => ({
    ...jest.requireActual('@suite-common/mev'),
    selectIsMevProtectionFeatureEnabled: () => true,
}));
jest.mock('@suite-common/device', () => ({
    ...jest.requireActual('@suite-common/device'),
    selectSelectedDevice: () => ({ path: mockDevicePath }),
}));
jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    selectYieldApprovalInReview: () =>
        mockIsYieldTransaction ? { txType: mockApprovalType } : null,
    selectIsMevProtectionEnabled: () => mockIsMevProtectionEnabled,
    selectIsMevRelayAvailable: () => mockIsMevRelayAvailable,
    selectSendSerializedTx: () => mockSignedTransaction,
    cancelSignSendFormTransactionThunk: () => ({ type: 'test/clear-send' }),
    pushSendFormTransactionThunk: (params: Parameters<typeof pushSendFormTransactionThunk>[0]) => {
        mockPushTransaction(params);

        return () =>
            Promise.resolve({
                type: `test/push/${mockPushSuccess ? 'fulfilled' : 'rejected'}`,
                payload: mockPushSuccess
                    ? { success: true, payload: { txid: 'local-sent' } }
                    : { error: 'push-transaction-failed' },
                meta: {
                    requestStatus: mockPushSuccess ? 'fulfilled' : 'rejected',
                    requestId: 'test-push',
                },
            });
    },
    enhancePrecomposedTransactionThunk: () => mockEnhanceTransaction(),
    signTransactionThunk: () => mockSignTransaction(),
}));
jest.mock('@suite/modal', () => ({
    ...jest.requireActual('@suite/modal'),
    openDeferredModal: () => mockOpenReview(),
    selectIsTransactionReviewActive: () => false,
}));

const account = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const formState: FormState = {
    outputs: [],
    options: ['broadcast'],
    selectedFee: 'normal',
    feePerUnit: '1',
    feeLimit: '21000',
    isCoinControlEnabled: false,
    hasCoinControlBeenOpened: false,
    selectedUtxos: [],
};
const precomposedTransaction: PrecomposedTransactionFinal = {
    type: 'final',
    inputs: [],
    outputs: [],
    fee: '0',
    totalSpent: '0',
    feePerByte: '1',
    bytes: 1,
    outputsPermutation: [],
};
const analytics = mockDesktopAnalytics();

type SignAndPushParams = { shouldShowApprovalToast?: boolean; selectedAccount?: Account };

const signAndPush = async ({
    shouldShowApprovalToast,
    selectedAccount = account,
}: SignAndPushParams = {}) => {
    const getState = mock<() => SignAndPushSendFormTransactionThunkState>();
    const extra: SignAndPushSendFormTransactionThunkDeps = {
        actions: { onModalCancel: closeModal },
        services: {
            analytics,
            getDebugSettings: asGetter(() => ({})),
            suiteSync: mockSuiteSync(),
            migrateSuiteSyncLabelsForRbfTransaction: mockMigrateSuiteSyncLabelsForRbfTransaction(),
            getIsWindowVisible: mockGetIsWindowVisible(),
            getTradedAccountKeys: mockGetTradedAccountKeys(),
            networks: {
                getAccountSyncInterval: mockGetAccountSyncInterval(),
                signTransaction: mock(),
            },
        },
    };
    const { actions, dispatch } = createMockDispatch({ getState, extra });

    const result = await signAndPushSendFormTransactionThunk({
        selectedAccount,
        formState,
        precomposedTransaction,
        shouldShowApprovalToast,
    })(dispatch, getState, extra).unwrap();

    return { actions, result };
};

const send = async (options?: { shouldShowApprovalToast?: boolean }) =>
    (await signAndPush(options)).actions;

const rejectedSign = (payload: SignTransactionError | SignTransactionTimeoutError) => () =>
    Promise.resolve({
        type: 'test/sign/rejected',
        payload,
        meta: { requestStatus: 'rejected', requestId: 'test-sign' },
    });
const cancelEvents = () =>
    jest
        .mocked(analytics.report)
        .mock.calls.map(([event]) => event)
        .filter(event => event.type === 'transaction/cancel');

const confirmedEvents = () =>
    jest
        .mocked(analytics.report)
        .mock.calls.map(([event]) => event)
        .filter(event => event.type === events.sendConfirmedOnDeviceEvent.name);

describe('Send device confirmation and Earn allowance cancellation', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockIsYieldTransaction = true;
        mockApprovalType = 'approve';
        mockPushSuccess = false;
        mockEnhanceTransaction.mockImplementation(() => () => {
            const result = Promise.resolve(precomposedTransaction);

            return Object.assign(result, { unwrap: () => result });
        });
        mockSignTransaction.mockImplementation(
            () => () =>
                Promise.resolve({
                    type: 'test/sign/fulfilled',
                    payload: { serializedTx: 'signed' },
                    meta: { requestStatus: 'fulfilled', requestId: 'test-sign' },
                }),
        );
        mockOpenReview.mockImplementation(() => () => Promise.resolve(false));
    });

    it('reports one cancellation when a signed Earn approval or revoke review is closed', async () => {
        await send();
        expect(confirmedEvents()).toEqual([
            {
                type: events.sendConfirmedOnDeviceEvent.name,
                payload: { assetSymbol: 'eth' },
            },
        ]);
        expect(cancelEvents()).toEqual([
            {
                type: 'transaction/cancel',
                payload: { txType: 'yield', networkSymbol: 'eth', stage: 'review' },
            },
        ]);
    });

    it.each(['Failure_ActionCancelled', 'Failure_PinCancelled', 'Method_Cancel'] as const)(
        'reports signing cancellation for Earn allowance %s',
        async errorCode => {
            mockSignTransaction.mockImplementation(() =>
                rejectedSign({
                    error: 'sign-transaction-failed',
                    errorCode,
                    message: 'cancelled',
                }),
            );
            await send();
            expect(cancelEvents()).toEqual([
                {
                    type: 'transaction/cancel',
                    payload: { txType: 'yield', networkSymbol: 'eth', stage: 'signing' },
                },
            ]);
            expect(mockOpenReview).not.toHaveBeenCalled();
            expect(confirmedEvents()).toEqual([]);
        },
    );

    it.each([
        { error: 'sign-transaction-failed', errorCode: 'Failure_FirmwareError', message: 'failed' },
        {
            error: 'sign-transaction-timeout',
            errorCode: 'Method_Cancel',
            message: 'Signing process timed out.',
        },
    ] as const)('does not report signing failure/expiry as cancellation: $error', async error => {
        mockSignTransaction.mockImplementation(() => rejectedSign(error));
        await send();
        expect(cancelEvents()).toEqual([]);
        expect(mockOpenReview).not.toHaveBeenCalled();
        expect(confirmedEvents()).toEqual([]);
    });

    it('forwards the approval toast opt-out to the push thunk', async () => {
        mockOpenReview.mockImplementation(() => () => Promise.resolve(true));
        await send({ shouldShowApprovalToast: false });
        expect(mockPushTransaction).toHaveBeenCalledWith(
            expect.objectContaining({ shouldShowApprovalToast: false }),
        );
    });

    it.each(
        (['approve', 'revoke'] as const).flatMap(txType =>
            [true, false].map(success => ({ txType, success })),
        ),
    )('reports $txType outcome in the caller (success=$success)', async ({ txType, success }) => {
        mockApprovalType = txType;
        mockPushSuccess = success;
        mockOpenReview.mockImplementation(() => () => Promise.resolve(true));
        const actions = await send();
        expect(mockPushTransaction).toHaveBeenCalledWith({
            selectedAccount: account,
            isMevProtectionEnabled: false,
        });
        expect(
            actions
                .filter(transactionsActions.transactionBroadcastStatus.match)
                .map(action => action.payload),
        ).toEqual([
            {
                account,
                flow: txType,
                ...(success ? { status: 'success', txid: 'local-sent' } : { status: 'error' }),
            },
        ]);
    });

    it('does not classify a regular Send review cancellation as Earn', async () => {
        mockIsYieldTransaction = false;
        await send();
        expect(cancelEvents()).toEqual([]);
        expect(confirmedEvents()).toHaveLength(1);
    });

    it('does not classify a regular Send signing rejection as Earn', async () => {
        mockIsYieldTransaction = false;
        mockSignTransaction.mockImplementation(() =>
            rejectedSign({
                error: 'sign-transaction-failed',
                errorCode: 'Failure_ActionCancelled',
                message: 'cancelled',
            }),
        );
        await send();
        expect(cancelEvents()).toEqual([]);
        expect(confirmedEvents()).toEqual([]);
    });
});

describe('signAndPushSendFormTransactionThunk result', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockIsYieldTransaction = false;
        mockPushSuccess = false;
        mockIsMevProtectionEnabled = false;
        mockIsMevRelayAvailable = true;
        mockEnhanceTransaction.mockImplementation(() => () => {
            const result = Promise.resolve(precomposedTransaction);

            return Object.assign(result, { unwrap: () => result });
        });
        mockSignTransaction.mockImplementation(
            () => () =>
                Promise.resolve({
                    type: 'test/sign/fulfilled',
                    payload: { serializedTx: 'signed' },
                    meta: { requestStatus: 'fulfilled', requestId: 'test-sign' },
                }),
        );
        mockOpenReview.mockImplementation(() => () => Promise.resolve(true));
    });

    it('returns the original timeout error when signing times out', async () => {
        const timeoutError: SignTransactionTimeoutError = {
            error: 'sign-transaction-timeout',
            message: 'Signing process timed out.',
        };
        mockSignTransaction.mockImplementation(() => rejectedSign(timeoutError));

        const { result } = await signAndPush();

        expect(result).toEqual({ success: false, error: timeoutError });
    });

    it('does not start signing with a device selected during composition', async () => {
        mockEnhanceTransaction.mockImplementationOnce(() => () => {
            mockDevicePath = 'different-device';
            const result = Promise.resolve(precomposedTransaction);

            return Object.assign(result, { unwrap: () => result });
        });

        try {
            await signAndPush();
            expect(mockSignTransaction).not.toHaveBeenCalled();
            expect(mockOpenReview).not.toHaveBeenCalled();
        } finally {
            mockDevicePath = 'test-device';
        }
    });

    it('does not clear a newer Send signature when an earlier push fails', async () => {
        mockSignedTransaction = { tx: 'earlier-signature', symbol: asNetworkSymbol('eth') };
        mockPushTransaction.mockImplementationOnce(() => {
            mockSignedTransaction = { tx: 'newer-signature', symbol: asNetworkSymbol('eth') };
        });

        try {
            const { actions } = await signAndPush();

            expect(actions).not.toContainEqual(sendFormActions.clearSignedTransactionData());
        } finally {
            mockSignedTransaction = undefined;
        }
    });

    it('returns the original push error when pushing fails', async () => {
        const { result } = await signAndPush();

        expect(result).toEqual({ success: false, error: { error: 'push-transaction-failed' } });
    });

    it.each([
        { isMevProtectionEnabled: false, isMevRelayAvailable: true, isMevProtected: false },
        { isMevProtectionEnabled: true, isMevRelayAvailable: false, isMevProtected: false },
        { isMevProtectionEnabled: true, isMevRelayAvailable: true, isMevProtected: true },
    ])(
        'returns the txid and MEV protection $isMevProtected when the setting is $isMevProtectionEnabled and the relay available $isMevRelayAvailable',
        async ({ isMevProtectionEnabled, isMevRelayAvailable, isMevProtected }) => {
            mockPushSuccess = true;
            mockIsMevProtectionEnabled = isMevProtectionEnabled;
            mockIsMevRelayAvailable = isMevRelayAvailable;

            const { result } = await signAndPush();

            expect(result).toEqual({
                success: true,
                payload: { txid: 'local-sent', isMevProtected },
            });
        },
    );

    it('returns no MEV protection when the network does not support it', async () => {
        mockPushSuccess = true;
        mockIsMevProtectionEnabled = true;

        const { result } = await signAndPush({
            selectedAccount: mockWalletAccount({ symbol: asNetworkSymbol('btc') }),
        });

        expect(result).toEqual({
            success: true,
            payload: { txid: 'local-sent', isMevProtected: false },
        });
    });
});
