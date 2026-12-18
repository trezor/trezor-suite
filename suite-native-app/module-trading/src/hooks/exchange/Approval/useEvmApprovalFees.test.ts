import { type Store } from '@reduxjs/toolkit';

import { type TokenAddress } from '@suite-common/tokens';
import { tradingActions } from '@suite-common/trading';
import { type AccountsRootState, type FeesRootState } from '@suite-common/wallet-core';
import { mockAccountKey } from '@suite-common/wallet-types/mocks';
import { getFormDraftKey } from '@suite-common/wallet-utils';
import { getTranslation } from '@suite-native/intl';
import { renderHookWithStoreProvider, waitFor } from '@suite-native/test-utils-store';
import { createPrecomposedTxFinal, invityDexQuote } from '@suite-native/trading-fixtures';
import { type TradingRootState } from '@suite-native/trading-state';
import { type PrecomposedLevels } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { mergeDeepObject } from '@trezor/utils';

import { useEvmApprovalFees } from './useEvmApprovalFees';
import {
    type PreloadedStatePartial,
    type TradingTestPreloadedState,
    createTradingTestStore,
} from '../../../test-utils/tradingTestUtils';

type State = TradingRootState & AccountsRootState & FeesRootState;

const mockComposeEvmApprovalFeeLevelsThunk = jest.fn();

jest.mock('../../../thunks', () => ({
    composeEvmApprovalFeeLevelsThunk: (...args: any[]) =>
        mockComposeEvmApprovalFeeLevelsThunk(...args),
}));

describe('useEvmApprovalFees', () => {
    const exchangeFormDraftKey = getFormDraftKey('trading-exchange', '');

    const ethFeeInfoPreload = {
        eth: {
            status: 'loaded' as const,
            data: {
                blockHeight: 1000,
                blockTime: 15,
                minFee: 1,
                maxFee: 100,
                levels: [{ label: 'normal' as const, feePerUnit: '20', blocks: 1 }],
            },
        },
    };

    const dexQuoteWithApprovalData = {
        ...invityDexQuote,
        isDex: true,
        sendStringAmount: '100',
        send: 'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
        dexTx: {
            to: '0xdef1c0ded9bec7f1a1670819833240f027b25eff',
            data: '0x095ea7b3000000000000000000000000def171fe48cf0115b1d80b88dc8eab59176fee570000000000000000000000000000000000000000000000000000000005f5e100',
            value: '0x0',
        },
    };

    const feeLevelsWithUnaffordableNormal: PrecomposedLevels = {
        normal: { type: 'error', error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE_WITH_ETH_AMOUNT' },
        low: createPrecomposedTxFinal({
            fee: '1000',
            feePerByte: '10',
            totalSpent: '1000',
            bytes: 0,
        }),
    };

    const eth = asNetworkSymbol('eth');

    const baseOverrides: PreloadedStatePartial<TradingTestPreloadedState> = {
        wallet: {
            trading: {
                exchange: {
                    tradingAccountKey: mockAccountKey({
                        symbol: eth,
                        descriptor: 'eth1normal',
                    }),
                    selectedQuote: dexQuoteWithApprovalData as any,
                },
            },
        },
    };

    const createStore = (extraOverrides: PreloadedStatePartial<TradingTestPreloadedState> = {}) =>
        createTradingTestStore({
            tradeType: 'exchange',
            overrides: mergeDeepObject(baseOverrides, extraOverrides),
        });

    const renderUseEvmApprovalFees = (
        store: Store<State>,
        params?: Parameters<typeof useEvmApprovalFees>[0],
    ) =>
        renderHookWithStoreProvider(() => useEvmApprovalFees(params), {
            services: { store },
        });

    beforeEach(() => {
        mockComposeEvmApprovalFeeLevelsThunk.mockReset().mockImplementation(() => ({
            type: 'composeEvmApprovalFeeLevelsThunk',
            unwrap: jest.fn().mockResolvedValue({}),
        }));
    });

    it('should return isLoading true when fee is undefined', async () => {
        const { result } = await renderUseEvmApprovalFees(createStore());

        expect(result.current).toEqual(
            expect.objectContaining({
                fee: undefined,
                error: null,
                isLoading: true,
                composeFees: expect.any(Function),
            }),
        );
    });

    it('should return fee and isLoading false when composed transaction info is available', async () => {
        const store = createStore({
            wallet: { trading: { exchange: { selectedQuote: undefined } } },
        });

        store.dispatch(
            tradingActions.saveComposedTransactionInfo({
                selectedFee: 'normal',
                composed: { fee: '50000', feePerByte: '0' },
            }),
        );

        const { result } = await renderUseEvmApprovalFees(store);

        expect(result.current.fee).toBe('50000');
        expect(result.current.error).toBeNull();
        expect(result.current.isLoading).toBe(false);
    });

    it('should return translated error when composing fails', async () => {
        mockComposeEvmApprovalFeeLevelsThunk.mockImplementation(() => ({
            type: 'composeEvmApprovalFeeLevelsThunk',
            unwrap: jest.fn().mockRejectedValue(new Error('compose failed')),
        }));

        const store = createStore({
            wallet: {
                fees: {
                    [eth]: {
                        status: 'loaded' as const,
                        data: {
                            blockHeight: 1000,
                            blockTime: 15,
                            minFee: 1,
                            maxFee: 100,
                            levels: [{ label: 'normal', feePerUnit: '20', blocks: 1 }],
                        },
                    },
                },
            },
        });

        const { result } = await renderUseEvmApprovalFees(store);

        await waitFor(() => {
            expect(result.current.error).toBe(
                getTranslation('moduleTrading.composeAllowanceError'),
            );
        });

        expect(result.current.isLoading).toBe(false);
    });

    it('should stop loading and report an unavailable fee when the selected fee level cannot be composed', async () => {
        mockComposeEvmApprovalFeeLevelsThunk.mockImplementation(() => ({
            type: 'composeEvmApprovalFeeLevelsThunk',
            unwrap: jest.fn().mockResolvedValue(feeLevelsWithUnaffordableNormal),
        }));

        const store = createStore({ wallet: { fees: ethFeeInfoPreload } });

        const { result } = await renderUseEvmApprovalFees(store);

        await waitFor(() => {
            expect(result.current.isLoading).toBe(false);
        });

        expect(result.current.isFeeUnavailable).toBe(true);
        expect(result.current.fee).toBeUndefined();
        expect(result.current.error).toBeNull();
    });

    it('should not report an unavailable fee when only another fee level cannot be composed', async () => {
        mockComposeEvmApprovalFeeLevelsThunk.mockImplementation(() => ({
            type: 'composeEvmApprovalFeeLevelsThunk',
            unwrap: jest.fn().mockResolvedValue(feeLevelsWithUnaffordableNormal),
        }));

        const store = createStore({
            wallet: {
                fees: ethFeeInfoPreload,
                formDrafts: {
                    [exchangeFormDraftKey]: { selectedFee: 'low' },
                },
            },
        });

        const { result } = await renderUseEvmApprovalFees(store);

        await waitFor(() => {
            expect(mockComposeEvmApprovalFeeLevelsThunk).toHaveBeenCalledWith(
                expect.objectContaining({ selectedFeeLevel: 'low' }),
            );
        });

        expect(result.current.isFeeUnavailable).toBe(false);
    });

    it('should accept approvalTypeOverride parameter', async () => {
        const { result } = await renderUseEvmApprovalFees(createStore(), {
            approvalTypeOverride: 'ZERO',
        });

        expect(result.current).toEqual(
            expect.objectContaining({
                composeFees: expect.any(Function),
            }),
        );
    });

    it('should pass selected fee level from exchange form draft to compose thunk', async () => {
        const store = createStore({
            wallet: {
                fees: ethFeeInfoPreload,
                formDrafts: {
                    [exchangeFormDraftKey]: { selectedFee: 'high' },
                },
            },
        });

        await renderUseEvmApprovalFees(store);

        await waitFor(() => {
            expect(mockComposeEvmApprovalFeeLevelsThunk).toHaveBeenCalled();
        });

        expect(mockComposeEvmApprovalFeeLevelsThunk).toHaveBeenCalledWith(
            expect.objectContaining({
                selectedFeeLevel: 'high',
            }),
        );
    });

    it('should pass custom fee fields from exchange form draft when fee level is custom', async () => {
        const store = createStore({
            wallet: {
                fees: ethFeeInfoPreload,
                formDrafts: {
                    [exchangeFormDraftKey]: {
                        selectedFee: 'custom',
                        feeLimit: '21000',
                        feePerUnit: '25',
                        maxFeePerGas: '100',
                        maxPriorityFeePerGas: '2',
                    },
                },
            },
        });

        await renderUseEvmApprovalFees(store);

        await waitFor(() => {
            expect(mockComposeEvmApprovalFeeLevelsThunk).toHaveBeenCalled();
        });

        expect(mockComposeEvmApprovalFeeLevelsThunk).toHaveBeenCalledWith(
            expect.objectContaining({
                selectedFeeLevel: 'custom',
                customFee: {
                    feeLimit: '21000',
                    feePerUnit: '25',
                    maxFeePerGas: '100',
                    maxPriorityFeePerGas: '2',
                },
            }),
        );
    });

    it('should default to normal fee level when exchange form draft has no selected fee', async () => {
        const store = createStore({
            wallet: {
                fees: ethFeeInfoPreload,
                formDrafts: {
                    [exchangeFormDraftKey]: {
                        outputs: [
                            {
                                type: 'payment' as const,
                                address: '',
                                amount: '0',
                                fiat: '',
                                currency: { label: '', value: '' },
                                label: '',
                                token: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48' as TokenAddress,
                            },
                        ],
                    },
                },
            },
        });

        await renderUseEvmApprovalFees(store);

        await waitFor(() => {
            expect(mockComposeEvmApprovalFeeLevelsThunk).toHaveBeenCalled();
        });

        expect(mockComposeEvmApprovalFeeLevelsThunk).toHaveBeenCalledWith(
            expect.objectContaining({
                selectedFeeLevel: 'normal',
                customFee: undefined,
            }),
        );
    });
});
