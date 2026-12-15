import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { MODAL_OPEN_USER_CONTEXT, modalReducer, selectUserContextModalPayload } from '@suite/modal';
import { USER_CANCELLED_ERROR_CODES } from '@suite-common/earn-stablecoin';
import { mockGetAccountSyncInterval } from '@suite-common/networks/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { selectYieldTxReview, yieldReducer } from '@suite-common/wallet-core';
import {
    type Account,
    type EvmSelectedFee,
    type FeeLevelLabel,
    type FormStateTxType,
} from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import TrezorConnect, { asDeviceUniquePath } from '@trezor/connect';
import { asGetter } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { createDeferred } from '@trezor/utils';

import { cancelSigningModalOnDisconnectThunk } from '#src/actions/suite/cancelSigningModalOnDisconnectThunk';

import {
    PUSH_TRANSACTION_FAILED_CAUSE,
    type SendEarnTransactionDeps,
    type SendEarnTransactionState,
    openEarnTransactionSimulationThunk,
    sendEarnTransaction,
} from './earnTransaction';

const mockBuildEarnTransactionReview = jest.fn();
const mockDevice = mockSuiteDevice({
    path: 'current-path',
    connected: true,
    available: true,
    state: { staticSessionId: 'wallet@device:0' },
});
jest.mock('@suite-common/earn-stablecoin', () => ({
    ...jest.requireActual('@suite-common/earn-stablecoin'),
    buildEarnTransactionReview: (payload: unknown) => mockBuildEarnTransactionReview(payload),
}));

jest.mock('@suite-common/device', () => ({
    ...jest.requireActual('@suite-common/device'),
    selectSelectedDeviceKey: () => mockDevice.key,
    selectDeviceByKey: () => mockDevice,
}));

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    selectAddressDisplayType: () => 'original',
    selectIsMevProtectionEnabled: () => false,
    synchronizeSentTransactionThunk: () => () => Promise.resolve(),
}));

jest.mock('@suite-common/mev', () => ({
    selectIsMevProtectionFeatureEnabled: () => false,
}));

const account = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    deviceState: 'wallet@device:0',
}) as Account;

const createSigningStore = (isReviewModalConfirmed: boolean) => {
    const { store } = createTestCompositionRoot<SendEarnTransactionDeps, SendEarnTransactionState>({
        preloadedState: {},
        reducer: (state, action) => {
            const wallet = state?.wallet;

            return {
                ...state!,
                modal: modalReducer(state?.modal, action),
                wallet: {
                    ...wallet!,
                    stablecoinYield: yieldReducer(wallet?.stablecoinYield, action),
                },
            };
        },
        services: () => ({
            analytics: mockDesktopAnalytics(),
            networks: { getAccountSyncInterval: mockGetAccountSyncInterval() },
            getIsWindowVisible: asGetter(() => true),
            getTradedAccountKeys: asGetter(() => []),
        }),
        serializableCheck: {
            ignoredActions: [MODAL_OPEN_USER_CONTEXT],
            ignoredPaths: ['modal'],
        },
    }).services;

    const unsubscribe = store.subscribe(() => {
        const modal = selectUserContextModalPayload(store.getState());
        if (modal?.type === 'review-transaction') {
            unsubscribe();
            modal.decision.resolve(isReviewModalConfirmed);
        }
    });

    return store;
};

type SendTransactionParams = {
    isReviewModalConfirmed?: boolean;
    selectedFee?: EvmSelectedFee | null;
    selectedFeeLevel?: FeeLevelLabel;
    unsignedTransaction?: string;
    store?: ReturnType<typeof createSigningStore>;
    sourceAccount?: Account;
    owner?: typeof mockDevice;
    txType?: FormStateTxType;
    resolveSimulation?: () => void;
};

const sendTransaction = ({
    isReviewModalConfirmed = true,
    selectedFee = null,
    selectedFeeLevel = 'normal',
    unsignedTransaction = '{}',
    store = createSigningStore(isReviewModalConfirmed),
    sourceAccount = account,
    owner = mockDevice,
    txType = 'yield',
    resolveSimulation = jest.fn(),
}: SendTransactionParams = {}) =>
    sendEarnTransaction({
        account: sourceAccount,
        amount: '100',
        token: {
            symbol: 'usdc',
            decimals: 6,
            contractAddress: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
        },
        unsignedTransaction,
        device: owner,
        txType,
        dispatch: store.dispatch,
        getState: store.getState,
        simulation: { selectedFee, selectedFeeLevel, resolve: resolveSimulation },
    });

describe('sendEarnTransaction', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockBuildEarnTransactionReview.mockReturnValue({
            transactionForSigning: {
                to: '0xd63070114470f685b75B74D60EEc7c1113d33a3D',
                value: '0x0',
                data: '0x',
                chainId: 1,
                nonce: '0x1',
                gasLimit: '0x5208',
                gasPrice: '0x1',
            },
            formState: {},
            precomposedTransaction: { fee: '31500000000' },
        });
        jest.spyOn(TrezorConnect, 'ethereumSignTransaction').mockResolvedValue({
            success: true,
            payload: { v: '0x1', r: '0x2', s: '0x3', serializedTx: '0xsigned' },
        });
        jest.spyOn(TrezorBlockchain, 'pushTransaction').mockResolvedValue({
            success: true,
            payload: { txid: '0xtxid' },
        });
    });

    it('keeps an account from another wallet out of simulation and signing', async () => {
        const sourceAccount = { ...account, deviceState: 'another-wallet@device:0' } as const;
        const store = createSigningStore(false);
        await expect(
            openEarnTransactionSimulationThunk(
                { flow: 'deposit', account: sourceAccount, unsignedTx: '{}' },
                mockDevice,
            )(store.dispatch, store.getState),
        ).rejects.toMatchObject({ cause: 'Wallet_Mismatch' });
        expect(store.getActions()).toEqual([]);
        await expect(sendTransaction({ sourceAccount })).rejects.toMatchObject({
            cause: 'Wallet_Mismatch',
        });
        expect(TrezorConnect.ethereumSignTransaction).not.toHaveBeenCalled();
    });

    it('rejects a device path change after simulation, even for the same wallet', async () => {
        const owner = { ...mockDevice, path: asDeviceUniquePath('previous-path') };
        const resolveSimulation = jest.fn();
        const store = createSigningStore(false);

        await expect(sendTransaction({ owner, resolveSimulation, store })).rejects.toMatchObject({
            cause: 'Device_Disconnected',
        });

        expect(TrezorConnect.ethereumSignTransaction).not.toHaveBeenCalled();
        expect(store.getActions()).toEqual([]);
        expect(resolveSimulation).toHaveBeenCalledTimes(1);
    });

    it('carries the selected fee from simulation into the transaction review', async () => {
        mockBuildEarnTransactionReview.mockImplementationOnce(
            jest.requireActual('@suite-common/earn-stablecoin').buildEarnTransactionReview,
        );
        const store = createSigningStore(false);

        await sendTransaction({
            store,
            txType: 'stake',
            selectedFeeLevel: 'low',
            selectedFee: {
                type: 'legacy',
                gasLimit: '0x5208',
                gasPrice: '0x2',
            },
            unsignedTransaction: JSON.stringify({
                from: '0x1111111111111111111111111111111111111111',
                to: '0x2222222222222222222222222222222222222222',
                data: '0x',
                chainId: 1,
                gasLimit: '0x5208',
                nonce: '0x1',
                gasPrice: '0x1',
            }),
        });

        expect(store.getActions()).toContainEqual(
            expect.objectContaining({
                payload: expect.objectContaining({
                    precomposedForm: expect.objectContaining({
                        selectedFee: 'low',
                        txType: 'stake',
                        ethereumNonce: '1',
                    }),
                }),
            }),
        );
        expect(TrezorConnect.ethereumSignTransaction).toHaveBeenCalledWith(
            expect.objectContaining({ transaction: expect.objectContaining({ gasPrice: '0x2' }) }),
        );
        expect(TrezorBlockchain.pushTransaction).not.toHaveBeenCalled();
    });

    it.each([...USER_CANCELLED_ERROR_CODES])(
        'returns cancelled when signing fails with %s',
        async code => {
            jest.spyOn(TrezorConnect, 'ethereumSignTransaction').mockResolvedValue({
                success: false,
                error: { code, message: 'cancelled by user' },
            });

            await expect(sendTransaction()).resolves.toEqual({
                status: 'cancelled',
                stage: 'signing',
            });
        },
    );

    it('returns cancelled when the review modal is declined before broadcast', async () => {
        await expect(sendTransaction({ isReviewModalConfirmed: false })).resolves.toEqual({
            status: 'cancelled',
            stage: 'review',
        });
        expect(TrezorBlockchain.pushTransaction).not.toHaveBeenCalled();
    });

    it('throws with the connect code as cause for other signing failures', async () => {
        jest.spyOn(console, 'error').mockImplementation();
        jest.spyOn(TrezorConnect, 'ethereumSignTransaction').mockResolvedValue({
            success: false,
            error: { code: 'Failure_FirmwareError', message: 'firmware error' },
        });

        await expect(sendTransaction()).rejects.toMatchObject({
            cause: 'Failure_FirmwareError',
        });
    });

    it('preserves the broadcast rejection text and closes the approved review', async () => {
        jest.spyOn(console, 'error').mockImplementation();
        const store = createSigningStore(true);
        const message = 'Transport unavailable';
        jest.spyOn(TrezorBlockchain, 'pushTransaction').mockRejectedValueOnce(message);

        await expect(sendTransaction({ store })).rejects.toMatchObject({
            cause: PUSH_TRANSACTION_FAILED_CAUSE,
            message,
        });

        expect(selectUserContextModalPayload(store.getState())).toBeUndefined();
    });

    it('keeps the next transaction review intact when an earlier broadcast rejects', async () => {
        const store = createSigningStore(true);
        const broadcastStarted = createDeferred<void>();
        const firstBroadcast = createDeferred<never>();
        const error = new Error('Transport unavailable');
        jest.spyOn(TrezorBlockchain, 'pushTransaction').mockImplementationOnce(() => {
            broadcastStarted.resolve();

            return firstBroadcast.promise;
        });

        const firstSend = sendTransaction({ store });
        await broadcastStarted.promise;
        store.dispatch(cancelSigningModalOnDisconnectThunk(asDeviceUniquePath('current-path')));
        expect(selectUserContextModalPayload(store.getState())).toBeUndefined();

        const reviewOpened = createDeferred<void>();
        const unsubscribe = store.subscribe(() => {
            if (selectUserContextModalPayload(store.getState())?.type === 'review-transaction') {
                unsubscribe();
                reviewOpened.resolve();
            }
        });
        const secondSend = sendTransaction({ store });
        await reviewOpened.promise;
        const review = selectYieldTxReview(store.getState());
        const modal = selectUserContextModalPayload(store.getState());
        if (modal?.type !== 'review-transaction') {
            throw new Error('Expected the next transaction review.');
        }

        firstBroadcast.reject(error);
        await expect(firstSend).rejects.toMatchObject({
            cause: PUSH_TRANSACTION_FAILED_CAUSE,
            message: error.message,
        });

        expect(selectUserContextModalPayload(store.getState())).toBe(modal);
        expect(selectYieldTxReview(store.getState())).toBe(review);
        modal.decision.resolve(false);
        await expect(secondSend).resolves.toEqual({ status: 'cancelled', stage: 'review' });
        expect(selectYieldTxReview(store.getState()).precomposedForm).toBeUndefined();
    });

    it('returns the txid, fee and signed nonce after broadcast', async () => {
        await expect(sendTransaction()).resolves.toEqual({
            status: 'sent',
            txid: '0xtxid',
            fee: '31500000000',
            nonce: 1,
        });
    });
});
