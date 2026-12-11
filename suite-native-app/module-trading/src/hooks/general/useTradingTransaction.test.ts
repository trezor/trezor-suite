import { type Store } from '@reduxjs/toolkit';

import { type DeviceRootState } from '@suite-common/device';
import { type MessageSystemRootState } from '@suite-common/message-system';
import {
    type TradingError,
    type TradingRootStateWithDeviceAndAccounts,
} from '@suite-common/trading';
import {
    type AccountsRootState,
    type FormDraftRootState,
    type SendFormError,
    type WalletSettingsRootState,
} from '@suite-common/wallet-core';
import { type FormState } from '@suite-common/wallet-types';
import { type SettingsSliceRootState } from '@suite-native/settings';
import { act } from '@suite-native/test-utils-store';
import { type TokensRootState } from '@suite-native/tokens';
import {
    createPrecomposedTxFinal,
    getBtcAccount,
    getInitializedTradingStateWithQuotes,
} from '@suite-native/trading-fixtures';
import { type TradingRootState } from '@suite-native/trading-state';
import { type NativeSendRootState } from '@suite-native/transaction-management';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';

import { useTradingTransaction } from './useTradingTransaction';
import {
    createTradingTestStore,
    renderHookWithTradingProvider,
} from '../../test-utils/tradingTestUtils';

type State = TradingRootState &
    AccountsRootState &
    DeviceRootState &
    TradingRootStateWithDeviceAndAccounts &
    FormDraftRootState &
    WalletSettingsRootState &
    TokensRootState &
    NativeSendRootState &
    MessageSystemRootState &
    SettingsSliceRootState;

const mockComposeTradingTransaction = jest.fn();
const mockSendTransactionResult = jest.fn<
    {
        payload?: TradingError;
        meta: { requestId: string; requestStatus: 'fulfilled' | 'rejected' };
        error?: { message: string };
    },
    []
>();
const mockSigningResult = jest.fn<
    {
        payload: unknown;
        meta: { requestId: string; requestStatus: 'fulfilled' | 'rejected' };
        error?: { message: string };
    },
    []
>();

// Mock TrezorConnect to prevent errors during cleanup
jest.mock('@trezor/connect', () => ({
    ...jest.requireActual('@trezor/connect'),
    cancel: jest.fn(),
}));

// Mock the exchange thunks
jest.mock('@suite-common/trading', () => ({
    ...jest.requireActual('@suite-common/trading'),
    exchangeThunks: {
        sendTransactionThunk: (payload: unknown) => {
            const result = mockSendTransactionResult();

            return {
                type: 'sendTransactionThunkMock',
                payload,
                ...result,
                unwrap: () =>
                    result.meta.requestStatus === 'rejected'
                        ? Promise.reject(result.payload ?? result.error)
                        : Promise.resolve(result.payload),
            };
        },
    },
    sellThunks: {
        sendTransactionThunk: (payload: unknown) => {
            const result = mockSendTransactionResult();

            return {
                type: 'sellSendTransactionThunkMock',
                payload,
                ...result,
                unwrap: () =>
                    result.meta.requestStatus === 'rejected'
                        ? Promise.reject(result.payload ?? result.error)
                        : Promise.resolve(result.payload),
            };
        },
    },
}));

// Mock the thunks
jest.mock('../../thunks', () => ({
    signAndPushSendFormTransactionThunk: () => ({
        type: 'signAndPushSendFormTransactionThunkMock',
        ...mockSigningResult(),
    }),
}));

jest.mock('./useComposeTradingTransaction', () => ({
    useComposeTradingTransaction: () => ({
        composeTradingTransaction: mockComposeTradingTransaction,
    }),
}));

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
}));

const btc1Account = getBtcAccount({ descriptor: asAccountDescriptor('btc1') });
const btc2Account = getBtcAccount({ descriptor: asAccountDescriptor('btc2') });

describe('useTradingTransaction', () => {
    const getMockAccounts = () => [btc1Account, btc2Account];

    const getInitializedStore = ({ isSlip24Enabled = false } = {}) => {
        const tradingState = getInitializedTradingStateWithQuotes();

        // Add the required account keys to the exchange state
        tradingState.exchange.tradingAccountKey = btc1Account.key;
        tradingState.exchange.receiveAccountKey = btc2Account.key;
        // Set a selected quote so the hook can access selectedQuote.send
        tradingState.exchange.selectedQuote = tradingState.exchange.quotes[0];
        tradingState.sell.tradingAccountKey = btc1Account.key;
        tradingState.sell.selectedQuote = tradingState.sell.quotes[0];

        return createTradingTestStore({
            tradeType: 'exchange',
            overrides: {
                wallet: {
                    trading: tradingState,
                    accounts: getMockAccounts(),
                },
                ...(isSlip24Enabled
                    ? {
                          appSettings: { experimentalFeatures: ['slip24' as const] },
                          device: {
                              selectedDevice: {
                                  key: 'device-key',
                                  features: {
                                      major_version: 2,
                                      minor_version: 12,
                                      patch_version: 5,
                                  },
                              },
                          },
                      }
                    : {}),
            },
        });
    };

    const renderUseTradingTransaction = ({ store }: { store: Store<State> }) =>
        renderHookWithTradingProvider(() => useTradingTransaction({ tradeType: 'exchange' }), {
            services: { store },
        });

    beforeEach(() => {
        jest.clearAllMocks();
        mockComposeTradingTransaction.mockResolvedValue(undefined);
        mockSendTransactionResult.mockReturnValue({
            meta: { requestId: 'test-send', requestStatus: 'fulfilled' },
        });
        mockSigningResult.mockReturnValue({
            payload: { error: 'sign-transaction-timeout' },
            error: { message: 'Rejected' },
            meta: { requestId: 'test-sign', requestStatus: 'rejected' },
        });

        // Mock the serializedTx selector to return a proper value
        jest.spyOn(require('@suite-common/wallet-core'), 'selectSendSerializedTx').mockReturnValue({
            type: 'bitcoin',
            txid: 'test-txid',
            hex: 'test-hex',
        });

        // Mock the selectConvertedNetworkFeeInfo selector to return proper data by default
        jest.spyOn(
            require('@suite-common/wallet-core'),
            'selectConvertedNetworkFeeInfo',
        ).mockReturnValue({
            feePerUnit: '1000',
            feeLimit: '21000',
            estimatedFee: '21000000',
        });

        // Mock the selectDeepCopyOfFormDraft selector to return proper data by default
        jest.spyOn(
            require('@suite-common/wallet-core'),
            'selectDeepCopyOfFormDraft',
        ).mockReturnValue({
            selectedFee: 'normal',
            feePerUnit: '1000',
            feeLimit: '21000',
        });
    });

    describe('composeTradingTransaction', () => {
        it('should call composeTradingTransaction', async () => {
            const store = getInitializedStore();

            const { result } = await renderUseTradingTransaction({ store });

            await act(async () => {
                await result.current.composeTradingTransaction();
            });

            expect(mockComposeTradingTransaction).toHaveBeenCalledTimes(1);
        });
    });

    describe('signAndSendTransaction', () => {
        it('should call sendTransactionThunk with correct parameters', async () => {
            const store = getInitializedStore();
            const dispatchSpy = jest.spyOn(store, 'dispatch');
            const mockNextStep = jest.fn();

            const { result } = await renderUseTradingTransaction({ store });

            await act(async () => {
                expect(
                    await result.current.signAndSendTransaction({
                        nextStep: mockNextStep,
                        onError: jest.fn(),
                    }),
                ).toBe(true);
            });

            expect(dispatchSpy).toHaveBeenCalledWith({
                type: 'sendTransactionThunkMock',
                payload: {
                    account: expect.objectContaining({ key: btc1Account.key }),
                    trade: expect.any(Object),
                    returnUrl: '',
                    setMaxOutputId: undefined,
                    decimals: expect.any(Number),
                    shouldSendInSats: expect.any(Boolean),
                    isSlip24Active: false,
                    nextStep: mockNextStep,
                    processResponseData: expect.any(Function),
                    triggerAnalyticsTradeConfirmation: expect.any(Function),
                    signAndPushSendFormTransaction: expect.any(Function),
                },
                meta: { requestId: 'test-send', requestStatus: 'fulfilled' },
                unwrap: expect.any(Function),
            });
        });

        it('should pass isSlip24Active: true to sendTransactionThunk when the experimental feature is on', async () => {
            const store = getInitializedStore({ isSlip24Enabled: true });
            const dispatchSpy = jest.spyOn(store, 'dispatch');
            const mockNextStep = jest.fn();

            const { result } = await renderUseTradingTransaction({ store });

            await act(async () => {
                await result.current.signAndSendTransaction({
                    nextStep: mockNextStep,
                    onError: jest.fn(),
                });
            });

            expect(dispatchSpy).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'sendTransactionThunkMock',
                    payload: expect.objectContaining({ isSlip24Active: true }),
                }),
            );
        });
    });

    describe('signAndPushSendFormTransaction', () => {
        const formState: FormState = {
            outputs: [],
            feePerUnit: '',
            feeLimit: '',
            options: [],
            isCoinControlEnabled: false,
            hasCoinControlBeenOpened: false,
            selectedUtxos: [],
        };
        const signAndPushProps = {
            formState,
            precomposedTransaction: createPrecomposedTxFinal(),
            selectedAccount: btc1Account,
        };

        it('returns the original send form error when signing fails', async () => {
            const signError: SendFormError = {
                error: 'sign-transaction-failed',
                errorCode: 'Device_Disconnected',
                message: 'Device disconnected',
            };
            mockSigningResult.mockReturnValue({
                payload: signError,
                error: { message: 'Rejected' },
                meta: { requestId: 'test-sign', requestStatus: 'rejected' },
            });
            const { result } = await renderUseTradingTransaction({
                store: getInitializedStore(),
            });

            const signAndPushResult =
                await result.current.signAndPushSendFormTransaction(signAndPushProps);

            expect(signAndPushResult).toEqual({ success: false, error: signError });
        });

        it('returns the pushed transaction when signing and pushing succeed', async () => {
            mockSigningResult.mockReturnValue({
                payload: { success: true, payload: { txid: 'txid' } },
                meta: { requestId: 'test-sign', requestStatus: 'fulfilled' },
            });
            const { result } = await renderUseTradingTransaction({
                store: getInitializedStore(),
            });

            const signAndPushResult =
                await result.current.signAndPushSendFormTransaction(signAndPushProps);

            expect(signAndPushResult).toEqual({ success: true, payload: { txid: 'txid' } });
        });
    });

    describe('resolveConsent', () => {
        it('should set isConsentRequested to false and resolve the promise', async () => {
            const store = getInitializedStore();

            const { result } = await renderUseTradingTransaction({ store });

            // First, trigger the signAndSendTransaction to set up the promise
            const originalSendTransactionThunk =
                require('@suite-common/trading').exchangeThunks.sendTransactionThunk;
            require('@suite-common/trading').exchangeThunks.sendTransactionThunk = () => ({
                type: 'sendTransactionThunkMock',
                meta: { requestId: 'test-send', requestStatus: 'fulfilled' },
                unwrap: () => Promise.resolve(),
            });

            await act(async () => {
                await result.current.signAndSendTransaction({
                    nextStep: jest.fn(),
                    onError: jest.fn(),
                });
            });

            // Now resolve the push consent
            await act(() => {
                result.current.resolveTransactionSendConsent(true);
            });

            expect(result.current.isTransactionSendConsentRequested).toBe(false);

            // Restore the original mock
            require('@suite-common/trading').exchangeThunks.sendTransactionThunk =
                originalSendTransactionThunk;
        });
    });

    describe('useEffect cleanup', () => {
        it('should call TrezorConnect.cancel on unmount', async () => {
            const store = getInitializedStore();
            const { unmount } = await renderUseTradingTransaction({ store });

            // Get the mocked TrezorConnect.cancel function
            const TrezorConnect = require('@trezor/connect');
            const mockCancel = TrezorConnect.cancel;

            // Unmount the component to trigger the cleanup useEffect
            await unmount();

            // Verify that TrezorConnect.cancel was called
            expect(mockCancel).toHaveBeenCalled();
        });
    });
});
