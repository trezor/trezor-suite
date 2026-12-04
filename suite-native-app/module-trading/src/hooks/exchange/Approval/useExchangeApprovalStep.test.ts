import { type Store } from '@reduxjs/toolkit';

import { mockNetworksServices } from '@suite-common/networks/mocks';
import { selectTradingExchangeSelectedQuote, tradingExchangeActions } from '@suite-common/trading';
import { events } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { useOnNavigationRemove } from '@suite-native/navigation';
import { act } from '@suite-native/test-utils-store';
import { mercuryoFixedWorstQuote } from '@suite-native/trading-fixtures';
import { type TradingRootState } from '@suite-native/trading-state';

import { useEvmApprovalFees } from './useEvmApprovalFees';
import {
    type ExchangeApprovalStepVariant,
    useExchangeApprovalStep,
} from './useExchangeApprovalStep';
import {
    createTradingTestStore,
    renderHookWithTradingProvider,
} from '../../../test-utils/tradingTestUtils';

const mockConfirmApproval = jest.fn().mockResolvedValue({});
const mockOnApprovalTypeChange = jest.fn();

jest.mock('@suite-native/navigation', () => ({
    ...jest.requireActual('@suite-native/navigation'),
    useOnNavigationRemove: jest.fn(),
}));

jest.mock('./useApprovalFlow', () => ({
    useApprovalFlow: () => ({
        isReady: true,
        isConfirming: false,
        error: null,
        confirmApproval: mockConfirmApproval,
        onApprovalTypeChange: mockOnApprovalTypeChange,
    }),
}));

jest.mock('./useEvmApprovalFees', () => ({
    useEvmApprovalFees: jest.fn(),
}));

const mockedUseEvmApprovalFees = jest.mocked(useEvmApprovalFees);
const mockedUseOnNavigationRemove = jest.mocked(useOnNavigationRemove);
const mockAnalyticsReport = jest.fn();

type EvmApprovalFees = ReturnType<typeof useEvmApprovalFees>;

describe('useExchangeApprovalStep', () => {
    let store: Store<TradingRootState>;

    const mockFees = (overrides: Partial<EvmApprovalFees> = {}) => {
        mockedUseEvmApprovalFees.mockReturnValue({
            fee: '100000',
            isLoading: false,
            error: null,
            isFeeUnavailable: false,
            composeFees: jest.fn(),
            ...overrides,
        });
    };

    const renderApprovalStepHook = (
        isAfterRevoke: boolean | undefined,
        variant: ExchangeApprovalStepVariant = 'approve',
    ) =>
        renderHookWithTradingProvider(() => useExchangeApprovalStep({ variant, isAfterRevoke }), {
            services: {
                analytics: mockNativeAnalytics(mockAnalyticsReport),
                store,
                networks: mockNetworksServices(),
            },
            tradeType: 'exchange',
        });

    beforeEach(() => {
        jest.clearAllMocks();
        mockFees();

        store = createTradingTestStore({ tradeType: 'exchange' });
        store.dispatch(tradingExchangeActions.saveSelectedQuote(mercuryoFixedWorstQuote));
    });

    it('confirms a minimal approval once and reports the visit', async () => {
        const { result } = await renderApprovalStepHook(undefined);

        expect(mockConfirmApproval).toHaveBeenCalledTimes(1);
        expect(mockConfirmApproval).toHaveBeenCalledWith(
            expect.objectContaining({ approvalType: 'MINIMAL' }),
        );
        expect(result.current).toEqual(
            expect.objectContaining({
                quote: expect.objectContaining({ approvalType: 'MINIMAL' }),
                isReady: true,
                isDisabled: false,
            }),
        );
        expect(mockAnalyticsReport).toHaveBeenCalledWith({
            type: events.tradingExchangeEvent.name,
            payload: expect.objectContaining({ step: 'approval-preview', action: 'visit' }),
        });
    });

    it('does not confirm again after a failed confirmation', async () => {
        mockConfirmApproval.mockResolvedValueOnce(undefined);

        await renderApprovalStepHook(undefined);
        await act(() => {
            store.dispatch(
                tradingExchangeActions.saveSelectedQuote({
                    ...mercuryoFixedWorstQuote,
                    approvalType: 'INFINITE',
                }),
            );
        });

        expect(mockConfirmApproval).toHaveBeenCalledTimes(1);
    });

    it('does not override the approval type chosen after a failed confirmation', async () => {
        mockConfirmApproval.mockResolvedValueOnce(undefined);

        await renderApprovalStepHook(true);
        await act(() => {
            store.dispatch(
                tradingExchangeActions.saveSelectedQuote({
                    ...mercuryoFixedWorstQuote,
                    approvalType: 'INFINITE',
                }),
            );
        });

        expect(mockConfirmApproval).not.toHaveBeenCalledWith(
            expect.objectContaining({ approvalType: 'MINIMAL' }),
            expect.anything(),
        );
        expect(mockConfirmApproval).toHaveBeenCalledTimes(1);
        expect(selectTradingExchangeSelectedQuote(store.getState())?.approvalType).toBe('INFINITE');
    });

    it('does not confirm again after a successful confirmation', async () => {
        await renderApprovalStepHook(undefined);

        await act(() => {
            store.dispatch(
                tradingExchangeActions.saveSelectedQuote({
                    ...mercuryoFixedWorstQuote,
                    approvalType: 'INFINITE',
                }),
            );
        });

        expect(mockConfirmApproval).toHaveBeenCalledTimes(1);
    });

    it('resets the revoke approval type to minimal after a revoke', async () => {
        store.dispatch(
            tradingExchangeActions.saveSelectedQuote({
                ...mercuryoFixedWorstQuote,
                approvalType: 'ZERO',
            }),
        );

        await renderApprovalStepHook(true);

        expect(mockConfirmApproval).toHaveBeenCalledWith(
            expect.objectContaining({ approvalType: 'MINIMAL' }),
        );
    });

    it('keeps the selected approval type without a revoke', async () => {
        store.dispatch(
            tradingExchangeActions.saveSelectedQuote({
                ...mercuryoFixedWorstQuote,
                approvalType: 'INFINITE',
            }),
        );

        await renderApprovalStepHook(false);

        expect(mockConfirmApproval).toHaveBeenCalledWith(
            expect.objectContaining({ approvalType: 'INFINITE' }),
        );
    });

    it('is not ready while the fees are being composed', async () => {
        mockFees({ fee: undefined, isLoading: true });

        const { result } = await renderApprovalStepHook(undefined);

        expect(result.current.isReady).toBe(false);
        expect(result.current.isDisabled).toBe(false);
    });

    it('is disabled when the fee is unavailable', async () => {
        mockFees({ fee: undefined, isFeeUnavailable: true });

        const { result } = await renderApprovalStepHook(undefined);

        expect(result.current.isDisabled).toBe(true);
    });

    it('reports the approval type change', async () => {
        const { result } = await renderApprovalStepHook(undefined);

        await act(() => result.current.onApprovalTypeChange('INFINITE'));

        expect(mockOnApprovalTypeChange).toHaveBeenCalledWith('INFINITE');
        expect(mockAnalyticsReport).toHaveBeenCalledWith({
            type: events.tradingExchangeEvent.name,
            payload: expect.objectContaining({
                step: 'approval-preview',
                action: 'value_change',
            }),
        });
    });

    it('clears the selected quote on a removal attempt', async () => {
        await renderApprovalStepHook(undefined);

        await act(() =>
            mockedUseOnNavigationRemove.mock.calls
                .at(-1)?.[0]
                .onRemoveAttempt?.({ type: 'GO_BACK' }),
        );

        expect(selectTradingExchangeSelectedQuote(store.getState())).toBeUndefined();
    });

    it('composes minimal fees without an approval type override', async () => {
        await renderApprovalStepHook(undefined);

        expect(mockedUseEvmApprovalFees).toHaveBeenCalledWith({ approvalTypeOverride: undefined });
    });

    describe('revoke variant', () => {
        it('confirms a zero approval once, composes zero fees and reports the visit', async () => {
            const { result } = await renderApprovalStepHook(undefined, 'revoke');

            expect(mockConfirmApproval).toHaveBeenCalledTimes(1);
            expect(mockConfirmApproval).toHaveBeenCalledWith(
                expect.objectContaining({ approvalType: 'ZERO' }),
            );
            expect(mockedUseEvmApprovalFees).toHaveBeenCalledWith({ approvalTypeOverride: 'ZERO' });
            expect(selectTradingExchangeSelectedQuote(store.getState())?.approvalType).toBe('ZERO');
            expect(result.current).toEqual(
                expect.objectContaining({ isReady: true, isDisabled: false }),
            );
            expect(mockAnalyticsReport).toHaveBeenCalledWith({
                type: events.tradingExchangeEvent.name,
                payload: expect.objectContaining({ step: 'revoke-preview', action: 'visit' }),
            });
        });
    });
});
