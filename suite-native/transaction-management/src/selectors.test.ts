import { asDeviceKey } from '@suite-common/suite-types';
import type { FeeLevelLabel, FormState } from '@suite-common/wallet-types';
import {
    getDefaultValues,
    isClearSignedEvmTradingSwapTransaction,
} from '@suite-common/wallet-utils';
import type { GeneralPrecomposedLevels } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    BTC_ACCOUNT_KEY,
    ETH_ACCOUNT_KEY,
    getEthAccount,
    getWalletState,
} from './__fixtures__/walletState';
import {
    type TransactionReviewOutputsState,
    selectCustomFeeLevel,
    selectFeeLevelTransactionBytes,
    selectFeeLevels,
    selectFormDraftByPrefix,
    selectIsClearSignedTradingSwap,
    selectIsTransactionAlreadySigned,
    selectReviewSummaryOutputFromPrecomposedForm,
    selectTransactionReviewOutputs,
    selectTransactionReviewOutputsFromPrecomposedForm,
} from './selectors';
import { type NativeSendRootState } from './sendFormSlice';

const btcSymbol = asNetworkSymbol('btc');

const mockConstructTransactionReviewOutputs = jest.fn();
const mockGetTransactionReviewOutputState = jest.fn();

jest.mock('@suite-common/wallet-utils', () => ({
    ...jest.requireActual('@suite-common/wallet-utils'),
    isClearSignedEvmTradingSwapTransaction: jest.fn().mockReturnValue(false),
    constructTransactionReviewOutputs: (...args: unknown[]) =>
        mockConstructTransactionReviewOutputs(...args),
    getTransactionReviewOutputState: (...args: unknown[]) =>
        mockGetTransactionReviewOutputState(...args),
    getIsUpdatedSendFlow: () => true,
}));

const createMockState = (
    overrides: Partial<NativeSendRootState['wallet']['send']> = {},
): NativeSendRootState => ({
    wallet: {
        send: {
            feeLevels: {},
            error: null,
            drafts: {},
            ...overrides,
        },
    },
});

// The device of the fixture accounts: a review finds it among `devices` by the wallet of its account
// and reads the selected entry, which shares the key.
const getAccountDevice = (key: string, path: string) => ({
    key,
    path,
    id: 'device-id',
    state: { staticSessionId: getEthAccount().deviceState },
});

describe('transaction-management selectors', () => {
    describe('selectFeeLevels', () => {
        it('should return fee levels from state', () => {
            const mockFeeLevels: GeneralPrecomposedLevels = {
                normal: {
                    type: 'final',
                    fee: '1000',
                    feePerByte: '1',
                    feeLimit: '1000',
                    bytes: 1500,
                },
            } as unknown as GeneralPrecomposedLevels;

            const state = createMockState({ feeLevels: mockFeeLevels });
            const result = selectFeeLevels(state);

            expect(result).toEqual(mockFeeLevels);
        });

        it('should return empty object when no fee levels', () => {
            const state = createMockState();
            const result = selectFeeLevels(state);

            expect(result).toEqual({});
        });
    });

    describe('selectCustomFeeLevel', () => {
        it('should return custom fee level when it exists', () => {
            const mockCustomFeeLevel: GeneralPrecomposedLevels = {
                type: 'final',
                fee: '1500',
                feePerByte: '1.5',
                feeLimit: '1000',
                bytes: 1000,
                totalSpent: '2500',
            } as unknown as GeneralPrecomposedLevels;

            const mockFeeLevels: GeneralPrecomposedLevels = {
                custom: mockCustomFeeLevel,
                normal: {
                    type: 'final',
                    fee: '1000',
                    feePerByte: '1',
                    feeLimit: '1000',
                    bytes: 1000,
                    totalSpent: '1000',
                },
            } as unknown as GeneralPrecomposedLevels;

            const state = createMockState({ feeLevels: mockFeeLevels });
            const result = selectCustomFeeLevel(state);

            expect(result).toEqual(mockCustomFeeLevel);
        });

        it('should return undefined when custom fee level does not exist', () => {
            const mockFeeLevels: GeneralPrecomposedLevels = {
                normal: {
                    type: 'final',
                    fee: '1000',
                    feePerByte: '1',
                    feeLimit: '1000',
                    bytes: 1000,
                },
            } as unknown as GeneralPrecomposedLevels;

            const state = createMockState({ feeLevels: mockFeeLevels });
            const result = selectCustomFeeLevel(state);

            expect(result).toBeUndefined();
        });
    });

    describe('selectFeeLevelTransactionBytes', () => {
        it('should return bytes when fee level exists and has bytes', () => {
            const mockFeeLevels: GeneralPrecomposedLevels = {
                normal: {
                    type: 'final',
                    fee: '1000',
                    feePerByte: '1',
                    feeLimit: '1000',
                    bytes: 1500,
                },
            } as unknown as GeneralPrecomposedLevels;

            const state = createMockState({ feeLevels: mockFeeLevels });
            const result = selectFeeLevelTransactionBytes(state, 'normal');

            expect(result).toBe(1500);
        });

        it('should calculate bytes for Ethereum-based fee level', () => {
            const mockFeeLevels: GeneralPrecomposedLevels = {
                normal: {
                    type: 'final',
                    fee: '1000',
                    feePerByte: '2',
                    feeLimit: '500',
                    bytes: 0, // Ethereum-based fee level
                },
            } as unknown as GeneralPrecomposedLevels;

            const state = createMockState({ feeLevels: mockFeeLevels });
            const result = selectFeeLevelTransactionBytes(state, 'normal');

            // Expected calculation: 1000 / 2 / 500 = 1
            expect(result).toBe(1);
        });

        it('should return 0 when fee level does not exist', () => {
            const state = createMockState();
            const result = selectFeeLevelTransactionBytes(state, 'normal' as FeeLevelLabel);

            expect(result).toBe(0);
        });

        it('should return 0 when fee level has error type', () => {
            const mockFeeLevels: GeneralPrecomposedLevels = {
                normal: {
                    type: 'error',
                    error: 'Transaction failed',
                },
            } as unknown as GeneralPrecomposedLevels;

            const state = createMockState({ feeLevels: mockFeeLevels });
            const result = selectFeeLevelTransactionBytes(state, 'normal');

            expect(result).toBe(0);
        });
    });

    describe('selectIsTransactionAlreadySigned', () => {
        it('should be false when wallet.send.serializedTx is not defined', () => {
            const state = createMockState();

            expect(selectIsTransactionAlreadySigned(state)).toBe(false);
        });

        it('should be true when wallet.send.serializedTx is defined', () => {
            const state = createMockState({
                serializedTx: { tx: 'tx_data', symbol: btcSymbol },
            });

            expect(selectIsTransactionAlreadySigned(state)).toBe(true);
        });
    });

    describe('selectIsClearSignedTradingSwap', () => {
        const DEVICE_KEY = asDeviceKey('device-key');

        const buildClearSignedTradingSwapState = ({
            includeAccount = true,
            includeDevice = true,
            includePrecomposedForm = true,
            includePrecomposedTx = true,
        } = {}): TransactionReviewOutputsState =>
            ({
                wallet: {
                    ...getWalletState(),
                    accounts: includeAccount ? [getEthAccount()] : [],
                    send: {
                        ...getWalletState().send,
                        precomposedTx: includePrecomposedTx ? { outputs: [] } : undefined,
                        precomposedForm: includePrecomposedForm
                            ? { transactionData: null, trading: null }
                            : undefined,
                    },
                    formDrafts: {},
                },
                device: {
                    devices: [],
                    selectedDevice: includeDevice
                        ? { key: DEVICE_KEY, connected: true }
                        : undefined,
                },
            }) as unknown as TransactionReviewOutputsState;

        beforeEach(() => {
            jest.clearAllMocks();
        });

        it('returns false when account is missing', () => {
            const state = buildClearSignedTradingSwapState({ includeAccount: false });
            const result = selectIsClearSignedTradingSwap(state, ETH_ACCOUNT_KEY, DEVICE_KEY);

            expect(result).toBe(false);
            expect(isClearSignedEvmTradingSwapTransaction).not.toHaveBeenCalled();
        });

        it('returns false when device is missing', () => {
            const state = buildClearSignedTradingSwapState({ includeDevice: false });
            const result = selectIsClearSignedTradingSwap(state, ETH_ACCOUNT_KEY, DEVICE_KEY);

            expect(result).toBe(false);
            expect(isClearSignedEvmTradingSwapTransaction).not.toHaveBeenCalled();
        });

        it('returns false when precomposedForm is missing', () => {
            const state = buildClearSignedTradingSwapState({ includePrecomposedForm: false });
            const result = selectIsClearSignedTradingSwap(state, ETH_ACCOUNT_KEY, DEVICE_KEY);

            expect(result).toBe(false);
            expect(isClearSignedEvmTradingSwapTransaction).not.toHaveBeenCalled();
        });

        it('returns false when precomposedTx is missing', () => {
            const state = buildClearSignedTradingSwapState({ includePrecomposedTx: false });
            const result = selectIsClearSignedTradingSwap(state, ETH_ACCOUNT_KEY, DEVICE_KEY);

            expect(result).toBe(false);
            expect(isClearSignedEvmTradingSwapTransaction).not.toHaveBeenCalled();
        });

        it('returns true when all data is present and the transaction is clear-signed', () => {
            (isClearSignedEvmTradingSwapTransaction as jest.Mock).mockReturnValueOnce(true);

            const state = buildClearSignedTradingSwapState();
            const result = selectIsClearSignedTradingSwap(state, ETH_ACCOUNT_KEY, DEVICE_KEY);

            expect(result).toBe(true);
            expect(isClearSignedEvmTradingSwapTransaction).toHaveBeenCalledTimes(1);
        });

        it('returns false when all data is present but the transaction is not clear-signed', () => {
            const state = buildClearSignedTradingSwapState();
            const result = selectIsClearSignedTradingSwap(state, ETH_ACCOUNT_KEY, DEVICE_KEY);

            expect(result).toBe(false);
            expect(isClearSignedEvmTradingSwapTransaction).toHaveBeenCalledTimes(1);
        });
    });

    describe('selectFormDraftByPrefix', () => {
        const MOCK_DRAFT = { outputs: [{ type: 'payment', address: '0x123' }] };

        const buildState = (walletOverrides = {}): TransactionReviewOutputsState =>
            ({
                wallet: {
                    ...getWalletState(),
                    send: { ...getWalletState().send, drafts: {} },
                    formDrafts: {},
                    ...walletOverrides,
                },
                device: { selectedDevice: undefined },
            }) as unknown as TransactionReviewOutputsState;

        it('reads from send.drafts for the send prefix', () => {
            const state = buildState({
                send: { ...getWalletState().send, drafts: { [ETH_ACCOUNT_KEY]: MOCK_DRAFT } },
            });
            const result = selectFormDraftByPrefix(state, 'send', ETH_ACCOUNT_KEY);

            expect(result).toEqual(MOCK_DRAFT);
        });

        it('reads from formDrafts keyed by prefix/accountKey for staking prefixes', () => {
            const state = buildState({ formDrafts: { [`stake/${ETH_ACCOUNT_KEY}`]: MOCK_DRAFT } });
            const result = selectFormDraftByPrefix(state, 'stake', ETH_ACCOUNT_KEY);

            expect(result).toEqual(MOCK_DRAFT);
        });

        it('reads from formDrafts keyed by prefix/ for non-staking non-send prefixes', () => {
            const state = buildState({ formDrafts: { 'trading-buy/': MOCK_DRAFT } });
            const result = selectFormDraftByPrefix(state, 'trading-buy', ETH_ACCOUNT_KEY);

            expect(result).toEqual(MOCK_DRAFT);
        });
    });

    describe('selectTransactionReviewOutputs', () => {
        const precomposedForm = { outputs: [] } as unknown as FormState;
        const DEVICE_KEY = asDeviceKey('device-key');
        const DEVICE_PATH = 'device-path';

        const buildState = (buttonRequests: { code: string }[]): TransactionReviewOutputsState =>
            ({
                wallet: {
                    ...getWalletState(),
                    send: {
                        ...getWalletState().send,
                        precomposedTx: { totalSpent: '1', fee: '1' },
                    },
                },
                device: {
                    devices: [getAccountDevice(DEVICE_KEY, DEVICE_PATH)],
                    selectedDevice: getAccountDevice(DEVICE_KEY, DEVICE_PATH),
                    buttonRequestsByPath: { [DEVICE_PATH]: buttonRequests },
                },
            }) as unknown as TransactionReviewOutputsState;

        beforeEach(() => {
            jest.clearAllMocks();
            mockConstructTransactionReviewOutputs.mockReturnValue([
                { type: 'address', value: 'addr' },
                { type: 'amount', value: '1' },
            ]);
            mockGetTransactionReviewOutputState.mockReturnValue('active');
        });

        it('returns null when the precomposed form is missing', () => {
            const state = buildState([]);

            expect(
                selectTransactionReviewOutputs(state, BTC_ACCOUNT_KEY, null, DEVICE_KEY),
            ).toBeNull();
        });

        it('maps constructed outputs with their review state', () => {
            const state = buildState([{ code: 'ButtonRequest_ConfirmOutput' }]);

            expect(
                selectTransactionReviewOutputs(state, BTC_ACCOUNT_KEY, precomposedForm, DEVICE_KEY),
            ).toEqual([
                { type: 'address', value: 'addr', state: 'active' },
                { type: 'amount', value: '1', state: 'active' },
            ]);
        });

        it('does not recompute when only the top-level state reference changes', () => {
            const state = buildState([{ code: 'ButtonRequest_ConfirmOutput' }]);
            const first = selectTransactionReviewOutputs(
                state,
                BTC_ACCOUNT_KEY,
                precomposedForm,
                DEVICE_KEY,
            );

            // A dispatch produces a new top-level state reference while the relevant slices
            // (account, device, precomposed transaction) stay the same.
            const nextState = { ...state };
            const second = selectTransactionReviewOutputs(
                nextState,
                BTC_ACCOUNT_KEY,
                precomposedForm,
                DEVICE_KEY,
            );

            expect(second).toBe(first);
            expect(mockConstructTransactionReviewOutputs).toHaveBeenCalledTimes(1);
        });

        it('recomputes when the send review button request count changes', () => {
            const state = buildState([{ code: 'ButtonRequest_ConfirmOutput' }]);
            selectTransactionReviewOutputs(state, BTC_ACCOUNT_KEY, precomposedForm, DEVICE_KEY);

            // A new button request arrives on the same device — only the button requests change.
            const nextState = {
                ...state,
                device: {
                    devices: [getAccountDevice(DEVICE_KEY, DEVICE_PATH)],
                    selectedDevice: getAccountDevice(DEVICE_KEY, DEVICE_PATH),
                    buttonRequestsByPath: {
                        [DEVICE_PATH]: [
                            { code: 'ButtonRequest_ConfirmOutput' },
                            { code: 'ButtonRequest_SignTx' },
                        ],
                    },
                },
            } as unknown as TransactionReviewOutputsState;
            selectTransactionReviewOutputs(nextState, BTC_ACCOUNT_KEY, precomposedForm, DEVICE_KEY);

            expect(mockConstructTransactionReviewOutputs).toHaveBeenCalledTimes(2);
            expect(mockGetTransactionReviewOutputState).toHaveBeenCalledWith(expect.any(Number), 2);
        });
    });

    describe('precomposed form review selectors', () => {
        const DEVICE_KEY = asDeviceKey('device-key');
        const DEVICE_PATH = 'device-path';
        const draftForm: FormState = {
            ...getDefaultValues({ value: 'usd', label: 'USD' }),
            trading: { activeSection: 'exchange', isSlip24Active: true },
        };
        const signedForm: FormState = {
            ...getDefaultValues({ value: 'usd', label: 'USD' }),
            trading: { activeSection: 'exchange', isSlip24Active: false },
        };

        const buildState = ({
            includePrecomposedForm = true,
        } = {}): TransactionReviewOutputsState =>
            ({
                wallet: {
                    ...getWalletState(),
                    send: {
                        ...getWalletState().send,
                        precomposedTx: { totalSpent: '10', fee: '1' },
                        precomposedForm: includePrecomposedForm ? signedForm : undefined,
                    },
                    formDrafts: { 'trading-exchange/': draftForm },
                },
                device: {
                    devices: [getAccountDevice(DEVICE_KEY, DEVICE_PATH)],
                    selectedDevice: getAccountDevice(DEVICE_KEY, DEVICE_PATH),
                    buttonRequestsByPath: { [DEVICE_PATH]: [] },
                },
            }) as unknown as TransactionReviewOutputsState;

        beforeEach(() => {
            jest.clearAllMocks();
            mockConstructTransactionReviewOutputs.mockReturnValue([
                { type: 'address', value: 'addr' },
            ]);
            mockGetTransactionReviewOutputState.mockReturnValue('success');
        });

        it('builds review outputs from the precomposed form instead of the form draft', () => {
            selectTransactionReviewOutputsFromPrecomposedForm(
                buildState(),
                BTC_ACCOUNT_KEY,
                DEVICE_KEY,
            );

            expect(mockConstructTransactionReviewOutputs).toHaveBeenCalledWith(
                expect.objectContaining({ precomposedForm: signedForm }),
            );
        });

        it('marks the summary active once every output of the precomposed form is confirmed', () => {
            expect(
                selectReviewSummaryOutputFromPrecomposedForm(
                    buildState(),
                    BTC_ACCOUNT_KEY,
                    DEVICE_KEY,
                ),
            ).toEqual({ state: 'active', totalSpent: '10', fee: '1' });
        });

        it('does not derive the summary state from the form draft', () => {
            const state = buildState({ includePrecomposedForm: false });

            expect(
                selectReviewSummaryOutputFromPrecomposedForm(state, BTC_ACCOUNT_KEY, DEVICE_KEY),
            ).toEqual({
                state: undefined,
                totalSpent: '10',
                fee: '1',
            });
        });
    });
});
