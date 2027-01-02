import { combineReducers } from '@reduxjs/toolkit';

import { yieldActions } from '@suite-common/wallet-core';
import { mockResolvedYieldFlowData, mockYieldSessionState } from '@suite-common/wallet-core/mocks';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { deviceAuthorizationReducer } from '@suite-native/device-authorization';
import { YieldStackRoutes } from '@suite-native/navigation';
import {
    act,
    createLightStore,
    createStaticReducer,
    renderHookWithStoreProvider,
} from '@suite-native/test-utils-store';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { useYieldDepositController } from './useYieldDepositController';
import { useYieldFlowScreenBase } from './useYieldFlowScreenBase';
import { mockYieldFlowScreenBaseResult } from '../../../../mocks/mockYieldFlowScreenBaseResult';
import { mockYieldPendingTransactionResult } from '../../../../mocks/mockYieldPendingTransactionResult';
import { useYieldDepositFees } from '../useYieldDepositFees';
import { useYieldDepositForm } from '../useYieldDepositForm';
import { useYieldDepositGasReserve } from '../useYieldDepositGasReserve';
import { useYieldPendingTransaction } from '../useYieldPendingTransaction';

const mockReplace = jest.fn();
const mockRouteParams = { accountKey: 'account-key', tokenContract: '0xtoken' };

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ navigate: jest.fn(), replace: mockReplace, dispatch: jest.fn() }),
    useRoute: () => ({ params: mockRouteParams }),
}));
jest.mock('@suite-native/navigation', () => ({
    ...jest.requireActual('@suite-native/navigation'),
    useNavigateToInitialScreen: () => jest.fn(),
}));
jest.mock('./useYieldFlowScreenBase');
jest.mock('../useYieldPendingTransaction');
jest.mock('../useYieldDepositForm');
jest.mock('../useYieldDepositGasReserve');
jest.mock('../useYieldDepositFees');
const mockHandleSubmitDeposit = jest.fn();
jest.mock('../useYieldDepositSubmit', () => ({
    useYieldDepositSubmit: () => ({ handleSubmitDeposit: mockHandleSubmitDeposit }),
}));
jest.mock('../useYieldPendingTransactionTracking', () => ({
    useYieldPendingTransactionTracking: jest.fn(),
}));
jest.mock('../useRefreshYieldDepositAllowanceOnIdle', () => ({
    useRefreshYieldDepositAllowanceOnIdle: jest.fn(),
}));
jest.mock('../useReturnToYieldDepositWrapStep', () => ({
    useReturnToYieldDepositWrapStep: () => jest.fn(),
}));
jest.mock('../useYieldFlowAnalytics', () => ({
    ...jest.requireActual('../useYieldFlowAnalytics'),
    useYieldFormExitAnalytics: jest.fn(),
}));

const useYieldFlowScreenBaseMock = jest.mocked(useYieldFlowScreenBase);
const useYieldPendingTransactionMock = jest.mocked(useYieldPendingTransaction);
const useYieldDepositFormMock = jest.mocked(useYieldDepositForm);
const useYieldDepositGasReserveMock = jest.mocked(useYieldDepositGasReserve);

const GAS_RESERVE = { recommended: '0.005' };

const buildFlowData = (formattedBalance: string) =>
    mockResolvedYieldFlowData({
        account: mockWalletAccount({ symbol: asNetworkSymbol('eth'), formattedBalance }),
        isWrappedNativeVault: false,
    });
const useYieldDepositFeesMock = jest.mocked(useYieldDepositFees);

const resolvedYieldFlowData = buildFlowData('0.2');

type ScreenBase = ReturnType<typeof useYieldFlowScreenBase>;

const buildSession = (step: 'approve' | 'action') =>
    mockYieldSessionState({
        step,
        approval: { allowanceAmount: '10', allowanceStatus: 'loaded' },
    });

const buildScreenBase = (overrides: Partial<ScreenBase> = {}): ScreenBase =>
    mockYieldFlowScreenBaseResult({
        session: buildSession('action'),
        yieldFlowData: resolvedYieldFlowData,
        ...overrides,
    });

const buildDepositForm = (amountValue: string) =>
    ({
        amountValue,
        availableBalance: '25',
        form: { formState: { isValid: true } },
        handleMaxPress: jest.fn(),
    }) as unknown as ReturnType<typeof useYieldDepositForm>;

const renderDepositController = () => {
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
                settings: createStaticReducer({ localCurrency: 'usd', bitcoinAmountUnit: 0 }),
            }),
        },
    });

    // The spy must be in place before the render — useDispatch captures store.dispatch then.
    const dispatchSpy = jest.spyOn(store, 'dispatch');

    return renderHookWithStoreProvider(useYieldDepositController, {
        services: { ...services, store },
    }).then(view => ({ ...view, services, dispatchSpy }));
};

describe('useYieldDepositController', () => {
    it('reports the same classified deposit compose failure as desktop', async () => {
        const { services } = await renderDepositController();

        await act(() =>
            useYieldDepositFeesMock.mock.calls.at(-1)?.[0].onComposeError?.('vault-chain-mismatch'),
        );

        expect(services.analytics.report).toHaveBeenCalledWith({
            type: 'yield/deposit',
            payload: {
                type: 'error',
                action: 'continue',
                networkSymbol: resolvedYieldFlowData.account.symbol,
                vaultId: resolvedYieldFlowData.vault.id,
                errorMessage: 'vault-chain-mismatch',
            },
        });
    });

    beforeEach(() => {
        jest.clearAllMocks();
        useYieldFlowScreenBaseMock.mockReturnValue(buildScreenBase());
        useYieldPendingTransactionMock.mockReturnValue(mockYieldPendingTransactionResult());
        useYieldDepositGasReserveMock.mockReturnValue(GAS_RESERVE);
        useYieldDepositFormMock.mockReturnValue(buildDepositForm('5'));
        useYieldDepositFeesMock.mockReturnValue({
            isDepositFeeReady: true,
            isPreparingDepositFee: false,
            preparedAction: null,
        } as unknown as ReturnType<typeof useYieldDepositFees>);
    });

    it('reports loading until the session reaches the action step', async () => {
        useYieldFlowScreenBaseMock.mockReturnValue(
            buildScreenBase({ session: buildSession('approve') }),
        );

        const { result } = await renderDepositController();

        expect(result.current.status).toBe('loading');
    });

    it('keeps the completed screen until the pending sheet is dismissed', async () => {
        const displayedPendingTransaction = {
            type: 'deposit',
            txid: '0xpending',
            amount: '5',
        } as const;
        useYieldFlowScreenBaseMock.mockReturnValue(
            buildScreenBase({ session: mockYieldSessionState({ step: 'complete' }) }),
        );
        useYieldPendingTransactionMock.mockReturnValue(
            mockYieldPendingTransactionResult({
                displayedPendingTransaction,
                isSheetPresented: true,
                pendingModalProps: {
                    fee: undefined,
                    isExploreDisabled: false,
                    onDismiss: jest.fn(),
                    onExplorePress: jest.fn(),
                    submittedAt: new Date(0),
                    txid: displayedPendingTransaction.txid,
                },
            }),
        );

        const { result, rerender } = await renderDepositController();

        if (result.current.status !== 'ready') throw new Error('not ready');
        expect(result.current.pendingModal?.pendingTransaction).toBe(displayedPendingTransaction);
        expect(result.current.isInteractionBlocked).toBe(true);
        expect(mockReplace).not.toHaveBeenCalled();

        useYieldPendingTransactionMock.mockReturnValue(
            mockYieldPendingTransactionResult({ displayedPendingTransaction }),
        );
        await rerender({});

        expect(mockReplace).toHaveBeenCalledWith(
            YieldStackRoutes.YieldDepositComplete,
            mockRouteParams,
        );
    });

    it('enables the submit with a covered amount and a ready fee', async () => {
        const { result } = await renderDepositController();

        if (result.current.status !== 'ready') throw new Error('not ready');
        expect(result.current.footer.isDisabled).toBe(false);
        expect(result.current.isApprovalInsufficient).toBe(false);
    });

    it('blocks the submit when the amount exceeds the allowance', async () => {
        useYieldDepositFormMock.mockReturnValue(buildDepositForm('15'));

        const { result } = await renderDepositController();

        if (result.current.status !== 'ready') throw new Error('not ready');
        expect(result.current.isApprovalInsufficient).toBe(true);
        expect(result.current.footer.isDisabled).toBe(true);
        expect(result.current.feeSection.isVisible).toBe(false);
    });

    it('does not submit or report when the continue is disabled', async () => {
        useYieldDepositFeesMock.mockReturnValue({
            isDepositFeeReady: false,
            isPreparingDepositFee: false,
            preparedAction: null,
        } as unknown as ReturnType<typeof useYieldDepositFees>);

        const { result, services } = await renderDepositController();

        const controller = result.current;
        if (controller.status !== 'ready') throw new Error('not ready');
        expect(controller.footer.isDisabled).toBe(true);
        await act(() => controller.footer.onContinue());

        expect(mockHandleSubmitDeposit).not.toHaveBeenCalled();
        expect(services.analytics.report).not.toHaveBeenCalled();
    });

    it('freezes the reserve into the deposit session', async () => {
        await renderDepositController();

        expect(useYieldDepositGasReserveMock).toHaveBeenCalledWith({
            account: resolvedYieldFlowData.account,
            isWrappedNativeVault: false,
            tokenContractAddress: resolvedYieldFlowData.token.contractAddress,
            flowKey: resolvedYieldFlowData.flowKey,
        });
    });

    it('shows no fee reserve alert when the native balance covers the recommended reserve', async () => {
        const { result } = await renderDepositController();

        if (result.current.status !== 'ready') throw new Error('not ready');
        expect(result.current.feeReserveTopUpAmount).toBeNull();
    });

    it('recommends a top-up below the recommended reserve without blocking the deposit', async () => {
        useYieldFlowScreenBaseMock.mockReturnValue(
            buildScreenBase({ yieldFlowData: buildFlowData('0.001') }),
        );

        const { result } = await renderDepositController();

        if (result.current.status !== 'ready') throw new Error('not ready');
        expect(result.current.feeReserveTopUpAmount).toBe('0.005');
        expect(result.current.footer.isDisabled).toBe(false);
    });

    it('disposes the session on close', async () => {
        const { result, dispatchSpy } = await renderDepositController();

        const controller = result.current;
        if (controller.status !== 'ready') throw new Error('not ready');
        await act(() => controller.header.onClose());

        expect(dispatchSpy).toHaveBeenCalledWith(
            yieldActions.disposeSession({ flowType: 'deposit', flowKey: 'flow-key' }),
        );
    });

    it('keeps the session on close while a transaction is pending', async () => {
        useYieldFlowScreenBaseMock.mockReturnValue(
            buildScreenBase({
                session: mockYieldSessionState({
                    step: 'action',
                    approval: { allowanceAmount: '10', allowanceStatus: 'loaded' },
                    action: {
                        pendingTransaction: { type: 'deposit', txid: '0xtxid', amount: '5' },
                    },
                }),
            }),
        );

        const { result, dispatchSpy } = await renderDepositController();

        const controller = result.current;
        if (controller.status !== 'ready') throw new Error('not ready');
        await act(() => controller.header.onClose());

        expect(dispatchSpy).not.toHaveBeenCalledWith(
            yieldActions.disposeSession({ flowType: 'deposit', flowKey: 'flow-key' }),
        );
    });

    it('blocks the submit when the deposit is disabled by the message system', async () => {
        useYieldFlowScreenBaseMock.mockReturnValue(
            buildScreenBase({
                messageSystem: {
                    isDisabled: true,
                    content: 'off',
                    variant: 'warning',
                } as ScreenBase['messageSystem'],
            }),
        );

        const { result } = await renderDepositController();

        if (result.current.status !== 'ready') throw new Error('not ready');
        expect(result.current.footer.isDisabled).toBe(true);
        expect(result.current.disabledAlert).toEqual({ content: 'off', variant: 'warning' });
    });
});
