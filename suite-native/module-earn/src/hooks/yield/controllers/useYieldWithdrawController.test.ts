import { createElement } from 'react';
import { Keyboard } from 'react-native';

import { combineReducers } from '@reduxjs/toolkit';

import { messageSystemInitialState } from '@suite-common/message-system';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { toTokenAddress } from '@suite-common/tokens';
import { yieldActions } from '@suite-common/wallet-core';
import { mockResolvedYieldFlowData, mockYieldSessionState } from '@suite-common/wallet-core/mocks';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { deviceAuthorizationReducer } from '@suite-native/device-authorization';
import { type YieldFlowParams, YieldStackRoutes } from '@suite-native/navigation';
import {
    act,
    createLightStore,
    createStaticReducer,
    renderHookWithStoreProvider,
    renderWithStoreProvider,
} from '@suite-native/test-utils-store';
import { FeeSelector } from '@suite-native/transaction-management';

import { useYieldFlowScreenBase } from './useYieldFlowScreenBase';
import { useYieldWithdrawController } from './useYieldWithdrawController';
import { mockYieldFlowScreenBaseResult } from '../../../../mocks/mockYieldFlowScreenBaseResult';
import { YieldWithdrawScreen } from '../../../screens/yield/YieldWithdrawScreen';
import { useYieldPendingSheet } from '../useYieldPendingSheet';
import { useYieldWithdrawFees } from '../useYieldWithdrawFees';

const mockNavigate = jest.fn();
const mockReplace = jest.fn();
let mockRouteParams: YieldFlowParams;

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ navigate: mockNavigate, replace: mockReplace, goBack: jest.fn() }),
    useRoute: () => ({ params: mockRouteParams }),
}));
jest.mock('./useYieldWithdrawController', () => {
    const actual = jest.requireActual('./useYieldWithdrawController');

    return { ...actual, useYieldWithdrawController: jest.fn(actual.useYieldWithdrawController) };
});
jest.mock('./useYieldFlowScreenBase');
jest.mock('../useYieldWithdrawFees');
jest.mock('../useYieldPendingSheet');
jest.mock('../useYieldPendingTransactionTracking', () => ({
    useYieldPendingTransactionTracking: jest.fn(),
}));
jest.mock('../useYieldFlowAnalytics', () => ({
    ...jest.requireActual('../useYieldFlowAnalytics'),
    useYieldFormExitAnalytics: jest.fn(),
}));
jest.mock('@suite-native/formatters', () => ({
    ...jest.requireActual('@suite-native/formatters'),
    useCryptoFiatConverters: () => null,
}));
jest.mock('@suite-native/transaction-management', () => ({
    ...jest.requireActual('@suite-native/transaction-management'),
    FeeSelector: jest.fn(() => null),
    useTransactionDetails: () => ({ explorerUrl: null, openInBlockchain: jest.fn() }),
}));

const useYieldFlowScreenBaseMock = jest.mocked(useYieldFlowScreenBase);
const useYieldWithdrawFeesMock = jest.mocked(useYieldWithdrawFees);
const useYieldPendingSheetMock = jest.mocked(useYieldPendingSheet);

const yieldFlowData = mockResolvedYieldFlowData();
const switchToShares = yieldActions.setWithdrawOperation({
    flowType: 'withdraw',
    flowKey: yieldFlowData.flowKey,
    operation: 'redeem',
});
const tokenContract = toTokenAddress('0xtoken');

// Omit thunk internals from the fee mock.
const withdrawFees = {
    feeInBaseUnits: null,
    formDraft: null,
    formDraftKey: '',
    hasFeeEstimationError: false,
    isComposingWithdrawFee: false,
    isFeeUnavailable: false,
    isWithdrawFeeReady: false,
    preparedAction: null,
    retryFeeEstimation: jest.fn(),
    selectedFee: undefined,
    updateFeeLevelThunk: jest.fn(),
} as unknown as ReturnType<typeof useYieldWithdrawFees>;

const pendingSheet: ReturnType<typeof useYieldPendingSheet> = {
    displayedPendingTransaction: undefined,
    isSheetPresented: false,
    handleSheetDismissed: jest.fn(),
};

const renderWithdrawController = () => {
    const services: NativeAnalyticsDep = { analytics: mockNativeAnalytics(jest.fn()) };
    const store = createLightStore({
        reducer: {
            deviceAuthorization: deviceAuthorizationReducer,
            device: createStaticReducer({ selectedDevice: { connected: true } }),
            locale: createStaticReducer({
                appLocaleCode: 'en-US',
                systemLocaleCode: 'en-US',
                isSystemLocaleUsed: true,
            }),
            wallet: combineReducers({
                accounts: createStaticReducer([]),
                settings: createStaticReducer({ localCurrency: 'usd', bitcoinAmountUnit: 0 }),
            }),
        },
    });

    const dispatch = jest.spyOn(store, 'dispatch');

    return renderHookWithStoreProvider(useYieldWithdrawController, {
        services: { ...services, store },
    }).then(view => ({ ...view, services, dispatch }));
};

describe('useYieldWithdrawController', () => {
    it('reports the classified compose failure with the active operation', async () => {
        useYieldFlowScreenBaseMock.mockReturnValue(
            mockYieldFlowScreenBaseResult({
                session: mockYieldSessionState({ step: 'action', withdrawOperation: 'redeem' }),
                yieldFlowData,
            }),
        );
        const { services } = await renderWithdrawController();

        await act(() =>
            useYieldWithdrawFeesMock.mock.calls
                .at(-1)?.[0]
                .onComposeError?.('missing-vault-address'),
        );

        expect(services.analytics.report).toHaveBeenCalledWith({
            type: 'yield/withdraw',
            payload: {
                type: 'error',
                action: 'continue',
                operation: 'redeem',
                networkSymbol: yieldFlowData.account.symbol,
                vaultId: yieldFlowData.vault.id,
                errorMessage: 'missing-vault-address',
            },
        });
    });

    beforeEach(() => {
        jest.clearAllMocks();
        mockNavigate.mockReset();
        jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => undefined);
        mockRouteParams = { accountKey: yieldFlowData.account.key, tokenContract };
        useYieldFlowScreenBaseMock.mockReturnValue(
            mockYieldFlowScreenBaseResult({ session: null, yieldFlowData }),
        );
        useYieldWithdrawFeesMock.mockReturnValue(withdrawFees);
        useYieldPendingSheetMock.mockReturnValue(pendingSheet);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it.each([
        { operation: 'withdraw', overLimit: '5.01', allowed: '5' },
        { operation: 'redeem', overLimit: '2.01', allowed: '2' },
    ] as const)(
        'caps $operation and uses the exact available underlying amount for Max',
        async ({ operation, overLimit, allowed }) => {
            const { vault } = yieldFlowData;
            if (!vault.outputToken) throw new Error('Missing receipt token');
            useYieldFlowScreenBaseMock.mockReturnValue(
                mockYieldFlowScreenBaseResult({
                    session: mockYieldSessionState({
                        step: 'action',
                        withdrawOperation: operation,
                    }),
                    yieldFlowData: mockResolvedYieldFlowData({
                        vault: {
                            ...vault,
                            state: {
                                liquidityState: { liquidity: '5', token: vault.token },
                                pricePerShareState: {
                                    price: '2.5',
                                    quoteToken: vault.token,
                                    shareToken: vault.outputToken,
                                },
                            },
                        },
                    }),
                }),
            );
            useYieldWithdrawFeesMock.mockReturnValue({ ...withdrawFees, isWithdrawFeeReady: true });
            const { result, dispatch, rerender } = await renderWithdrawController();
            const initial = result.current;
            if (initial.status !== 'ready') throw new Error('not ready');

            await act(() => initial.amountForm.onAmountChange(overLimit));
            if (result.current.status !== 'ready') throw new Error('not ready');
            expect(result.current.footer.isDisabled).toBe(true);
            expect(result.current.amountForm.validationError).toBe(
                'earn.yieldWithdrawFlowScreen.amountExceedsAvailable',
            );

            await act(() => initial.amountForm.onAmountChange(allowed));
            expect(result.current.footer.isDisabled).toBe(false);

            await act(() => initial.amountForm.onMaxChange(true));
            expect(result.current.amountForm.assetAmount).toBe('5');
            expect(result.current.amountForm.sharesAmount).toBe('2');
            expect(result.current.depositedRow?.amount).toBe(operation === 'withdraw' ? '10' : '4');
            expect(dispatch).toHaveBeenCalledWith(
                yieldActions.setWithdrawOperation({
                    flowType: 'withdraw',
                    flowKey: yieldFlowData.flowKey,
                    operation: 'withdraw',
                }),
            );

            useYieldFlowScreenBaseMock.mockReturnValue(
                mockYieldFlowScreenBaseResult({ session: null, yieldFlowData }),
            );
            await rerender({});
            expect(result.current.amountForm.isMaxSelected).toBe(false);
            expect(result.current.amountForm.assetAmount).toBe('5');
        },
    );

    it('stops further withdrawals when exit closes after the fee is ready', async () => {
        useYieldWithdrawFeesMock.mockReturnValue({
            ...withdrawFees,
            isWithdrawFeeReady: true,
            preparedAction: { amount: '1', unsignedTransaction: '{}' },
        });
        const { result, rerender } = await renderWithdrawController();
        const initial = result.current;
        if (initial.status !== 'ready') throw new Error('not ready');
        await act(() => initial.amountForm.onAmountChange('1'));

        useYieldFlowScreenBaseMock.mockReturnValue(
            mockYieldFlowScreenBaseResult({
                yieldFlowData: mockResolvedYieldFlowData({
                    vault: { ...yieldFlowData.vault, status: { enter: true, exit: false } },
                }),
            }),
        );
        await rerender({});
        if (result.current.status !== 'ready') throw new Error('not ready');
        expect(result.current.footer.isDisabled).toBe(true);
        await act(() => result.current.status === 'ready' && result.current.footer.onContinue());
        expect(mockNavigate).not.toHaveBeenCalled();
    });

    it('blocks the continue handler when the selected fee is unavailable', async () => {
        useYieldWithdrawFeesMock.mockReturnValue({
            ...withdrawFees,
            formDraft: { selectedFee: 'normal' } as NonNullable<typeof withdrawFees.formDraft>,
            isFeeUnavailable: true,
            preparedAction: { amount: '1', unsignedTransaction: '{}' },
        });
        const { result } = await renderWithdrawController();
        if (result.current.status !== 'ready') throw new Error('not ready');
        await act(
            () =>
                result.current.status === 'ready' && result.current.amountForm.onAmountChange('1'),
        );
        if (result.current.status !== 'ready') throw new Error('not ready');
        expect(result.current.footer.isDisabled).toBe(true);
        await act(() => result.current.status === 'ready' && result.current.footer.onContinue());
        expect(Keyboard.dismiss).not.toHaveBeenCalled();
        expect(mockNavigate).not.toHaveBeenCalled();
    });

    it.each(['withdraw', 'redeem'] as const)(
        'dismisses the keyboard before opening the %s review',
        async operation => {
            const events: string[] = [];
            jest.mocked(Keyboard.dismiss).mockImplementation(() => {
                events.push('dismiss');
            });
            mockNavigate.mockImplementationOnce(() => events.push('navigate'));
            useYieldWithdrawFeesMock.mockReturnValue({
                ...withdrawFees,
                formDraft: { selectedFee: 'normal' } as NonNullable<typeof withdrawFees.formDraft>,
                isWithdrawFeeReady: true,
                preparedAction: { amount: '1', unsignedTransaction: '{}' },
            });
            useYieldFlowScreenBaseMock.mockReturnValue(
                mockYieldFlowScreenBaseResult({
                    session: mockYieldSessionState({
                        step: 'action',
                        withdrawOperation: operation,
                    }),
                    yieldFlowData,
                }),
            );
            const { result, dispatch } = await renderWithdrawController();
            if (result.current.status !== 'ready') throw new Error('not ready');
            await act(
                () =>
                    result.current.status === 'ready' &&
                    result.current.amountForm.onAmountChange('1'),
            );
            if (result.current.status !== 'ready') throw new Error('not ready');
            expect(result.current.footer.isDisabled).toBe(false);
            await act(
                () => result.current.status === 'ready' && result.current.footer.onContinue(),
            );
            expect(dispatch).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: yieldActions.storeActionReviewData.type,
                    payload: expect.objectContaining({ flowType: 'withdraw', operation }),
                }),
            );
            expect(mockNavigate).toHaveBeenCalledWith(
                YieldStackRoutes.YieldWithdrawReview,
                mockRouteParams,
            );
            expect(events).toEqual(['dismiss', 'navigate']);
        },
    );

    it('shows only retry while the retained fee draft cannot be prepared', async () => {
        useYieldWithdrawFeesMock.mockReturnValue({
            ...withdrawFees,
            formDraft: { selectedFee: 'custom' } as NonNullable<typeof withdrawFees.formDraft>,
            selectedFee: 'custom',
            hasFeeEstimationError: true,
        });
        const { result, rerender } = await renderWithdrawController();
        if (result.current.status !== 'ready') throw new Error('not ready');

        expect(result.current.feeEstimationError?.onRetry).toBe(withdrawFees.retryFeeEstimation);
        expect(result.current.feeSelector).toBeNull();
        expect(result.current.footer.isDisabled).toBe(true);

        useYieldWithdrawFeesMock.mockReturnValue({
            ...withdrawFees,
            formDraft: { selectedFee: 'custom' } as NonNullable<typeof withdrawFees.formDraft>,
            selectedFee: 'custom',
        });
        await rerender({});
        if (result.current.status !== 'ready') throw new Error('not ready');

        expect(result.current.feeEstimationError).toBeNull();
        expect(result.current.feeSelector?.selectedFee).toBe('custom');
        expect(result.current.feeSelector?.formDraft.selectedFee).toBe('custom');
    });

    it('forwards the withdrawal Custom builder to the fee picker', async () => {
        const getCustomFeeLevel = jest.fn();
        useYieldWithdrawFeesMock.mockReturnValue({
            ...withdrawFees,
            formDraft: { selectedFee: 'normal' } as NonNullable<typeof withdrawFees.formDraft>,
            getCustomFeeLevel,
        });
        const { result } = await renderWithdrawController();
        if (result.current.status !== 'ready') throw new Error('not ready');
        expect(result.current.feeSelector?.getCustomFeeLevel).toBe(getCustomFeeLevel);
        jest.mocked(useYieldWithdrawController).mockReturnValue(result.current);
        try {
            await renderWithStoreProvider(createElement(YieldWithdrawScreen), {
                services: { analytics: mockNativeAnalytics(), networks: mockNetworksServices() },
                preloadedState: { messageSystem: messageSystemInitialState },
            });
            expect(FeeSelector).toHaveBeenCalledWith(
                expect.objectContaining({ getCustomFeeLevel }),
                undefined,
            );
        } finally {
            jest.mocked(useYieldWithdrawController).mockImplementation(
                jest.requireActual('./useYieldWithdrawController').useYieldWithdrawController,
            );
        }
    });

    it('switches the input unit and reports the toggle', async () => {
        const { result, services, dispatch } = await renderWithdrawController();

        const initial = result.current;
        if (initial.status !== 'ready') throw new Error('not ready');
        await act(() => initial.amountForm.onInputSwitch('secondary'));

        expect(dispatch).toHaveBeenCalledWith(switchToShares);
        expect(services.analytics.report).toHaveBeenCalledWith({
            type: 'yield/interaction',
            payload: {
                element: 'withdraw-unit-toggle',
                value: 'shares',
                networkSymbol: 'eth',
                vaultId: 'vault-id',
            },
        });
    });

    it('fills both amounts and switches to redeem on the max toggle from the asset view', async () => {
        const { result, services, dispatch } = await renderWithdrawController();

        const initial = result.current;
        if (initial.status !== 'ready') throw new Error('not ready');
        await act(() => initial.amountForm.onMaxChange(true));

        const controller = result.current;
        if (controller.status !== 'ready') throw new Error('not ready');
        expect(controller.amountForm.isMaxSelected).toBe(true);
        expect(dispatch).toHaveBeenCalledWith(switchToShares);
        expect(controller.amountForm.assetAmount).toBe('10');
        expect(controller.amountForm.sharesAmount).toBe('4');
        expect(controller.warning.isMaxWithdrawInfoVisible).toBe(true);
        expect(services.analytics.report).toHaveBeenCalledWith({
            type: 'yield/interaction',
            payload: {
                element: 'withdraw-max',
                value: 'asset',
                networkSymbol: 'eth',
                vaultId: 'vault-id',
            },
        });
    });

    it('clears both amounts when the max toggle is switched off', async () => {
        const { result } = await renderWithdrawController();

        const initial = result.current;
        if (initial.status !== 'ready') throw new Error('not ready');
        await act(() => initial.amountForm.onMaxChange(true));

        const afterMax = result.current;
        if (afterMax.status !== 'ready') throw new Error('not ready');
        await act(() => afterMax.amountForm.onMaxChange(false));

        const controller = result.current;
        if (controller.status !== 'ready') throw new Error('not ready');
        expect(controller.amountForm.isMaxSelected).toBe(false);
        expect(controller.amountForm.assetAmount).toBe('');
        expect(controller.amountForm.sharesAmount).toBe('');
        expect(controller.warning.isMaxWithdrawInfoVisible).toBe(false);
    });

    it('resumes a pending Max withdrawal and opens Unwrap after confirmation', async () => {
        const pendingTransaction = { type: 'redeem', txid: '0xredeem', amount: '8' } as const;
        useYieldFlowScreenBaseMock.mockReturnValue(
            mockYieldFlowScreenBaseResult({
                session: mockYieldSessionState({
                    step: 'action',
                    withdrawOperation: 'redeem',
                    action: { pendingTransaction },
                }),
                yieldFlowData,
            }),
        );
        useYieldPendingSheetMock.mockReturnValue({
            ...pendingSheet,
            displayedPendingTransaction: pendingTransaction,
            isSheetPresented: true,
        });

        const { result, rerender } = await renderWithdrawController();

        if (result.current.status !== 'ready') throw new Error('not ready');
        expect(result.current.pendingModal?.pendingTransaction).toEqual(pendingTransaction);
        expect(result.current.amountForm.isSharesInput).toBe(true);
        expect(result.current.isInteractionBlocked).toBe(true);
        expect(mockReplace).not.toHaveBeenCalled();

        useYieldFlowScreenBaseMock.mockReturnValue(
            mockYieldFlowScreenBaseResult({
                session: mockYieldSessionState({ step: 'unwrap', withdrawOperation: 'redeem' }),
                yieldFlowData,
            }),
        );
        useYieldPendingSheetMock.mockReturnValue(pendingSheet);
        await rerender({});

        expect(mockReplace).toHaveBeenCalledWith(
            YieldStackRoutes.YieldWithdrawUnwrap,
            mockRouteParams,
        );
    });

    it('replaces the screen with the completion once the session finishes', async () => {
        useYieldFlowScreenBaseMock.mockReturnValue(
            mockYieldFlowScreenBaseResult({
                session: mockYieldSessionState({ step: 'complete' }),
                yieldFlowData,
            }),
        );

        await renderWithdrawController();

        expect(mockReplace).toHaveBeenCalledWith(
            YieldStackRoutes.YieldWithdrawComplete,
            mockRouteParams,
        );
    });

    it('defers the step navigation while the pending sheet is dismissing', async () => {
        useYieldFlowScreenBaseMock.mockReturnValue(
            mockYieldFlowScreenBaseResult({
                session: mockYieldSessionState({ step: 'unwrap' }),
                yieldFlowData,
            }),
        );
        useYieldPendingSheetMock.mockReturnValue({ ...pendingSheet, isSheetPresented: true });

        await renderWithdrawController();

        expect(mockReplace).not.toHaveBeenCalled();
    });
});
