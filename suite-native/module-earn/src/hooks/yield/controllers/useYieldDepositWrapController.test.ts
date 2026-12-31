import { type ResolvedYieldFlowData } from '@suite-common/wallet-core';
import { mockResolvedYieldFlowData, mockYieldSessionState } from '@suite-common/wallet-core/mocks';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { deviceAuthorizationInitialState } from '@suite-native/device-authorization';
import {
    useMessageSystemWrappedNative,
    useMessageSystemYield,
    useYieldFlowData,
} from '@suite-native/earn';
import { YieldStackRoutes } from '@suite-native/navigation';
import { act, renderHookWithStoreProvider } from '@suite-native/test-utils-store';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { mockRestrictedEarnRegion } from '../../../../mocks/mockRestrictedEarnRegion';
import { mockYieldWrappedNativeStepResult } from '../../../../mocks/mockYieldWrappedNativeStepResult';
import { useYieldDepositGasReserve } from '../useYieldDepositGasReserve';
import { useYieldWrappedNativeStep } from '../useYieldWrappedNativeStep';
import { useYieldDepositWrapController } from './useYieldDepositWrapController';

const mockReplace = jest.fn();
const mockRouteParams = { accountKey: 'account-key', tokenContract: '0xtoken' };

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useIsFocused: () => true,
    useNavigation: () => ({ navigate: jest.fn(), replace: mockReplace }),
    useRoute: () => ({ params: mockRouteParams }),
}));
jest.mock('../useYieldWrappedNativeStep');
jest.mock('@suite-native/earn', () => ({
    ...jest.requireActual('@suite-native/earn'),
    useMessageSystemWrappedNative: jest.fn(),
    useMessageSystemYield: jest.fn(),
    useYieldFlowData: jest.fn(),
}));
jest.mock('../useYieldDepositGasReserve');

const useYieldFlowDataMock = jest.mocked(useYieldFlowData);
const useYieldWrappedNativeStepMock = jest.mocked(useYieldWrappedNativeStep);
const useMessageSystemYieldMock = jest.mocked(useMessageSystemYield);
const useYieldDepositGasReserveMock = jest.mocked(useYieldDepositGasReserve);
const useMessageSystemWrappedNativeMock = jest.mocked(useMessageSystemWrappedNative);

const GAS_RESERVE = { recommended: '0.005' };

const buildFlowData = (formattedBalance: string) =>
    mockResolvedYieldFlowData({
        account: mockWalletAccount({ symbol: asNetworkSymbol('eth'), formattedBalance }),
    });

const resolvedYieldFlowData = buildFlowData('0.2');

const enabledMessageSystem = { isDisabled: false, content: undefined, variant: undefined };

const renderWrapController = async (region?: typeof mockRestrictedEarnRegion) => {
    const services: NativeAnalyticsDep = { analytics: mockNativeAnalytics(jest.fn()) };
    const view = await renderHookWithStoreProvider(useYieldDepositWrapController, {
        services,
        preloadedState: {
            ...region,
            deviceAuthorization: deviceAuthorizationInitialState,
            device: { selectedDevice: { connected: true } },
        },
    });

    return { ...view, analytics: services.analytics };
};

describe('useYieldDepositWrapController', () => {
    it('reports skipping wrap without cancelling the deposit', async () => {
        const { analytics } = await renderWrapController();

        await act(() => useYieldWrappedNativeStepMock.mock.calls.at(-1)?.[0].onSkipAnalytics());

        expect(analytics.report).toHaveBeenCalledWith({
            type: 'yield/deposit',
            payload: {
                type: 'wrap',
                action: 'skip',
                networkSymbol: resolvedYieldFlowData.account.symbol,
                vaultId: resolvedYieldFlowData.vault.id,
            },
        });
    });

    it('attributes a compose error to the deposit wrap step', async () => {
        const { analytics } = await renderWrapController();

        await act(() =>
            useYieldWrappedNativeStepMock.mock.calls.at(-1)?.[0].onComposeError('missing-chain-id'),
        );

        expect(analytics.report).toHaveBeenCalledWith({
            type: 'yield/deposit',
            payload: {
                type: 'error',
                action: 'continue',
                networkSymbol: resolvedYieldFlowData.account.symbol,
                vaultId: resolvedYieldFlowData.vault.id,
                errorMessage: 'wrap-missing-chain-id',
            },
        });
    });

    beforeEach(() => {
        jest.clearAllMocks();
        useYieldFlowDataMock.mockReturnValue(resolvedYieldFlowData);
        useYieldWrappedNativeStepMock.mockReturnValue(mockYieldWrappedNativeStepResult());
        useYieldDepositGasReserveMock.mockReturnValue(GAS_RESERVE);
        useMessageSystemYieldMock.mockReturnValue(
            enabledMessageSystem as ReturnType<typeof useMessageSystemYield>,
        );
        useMessageSystemWrappedNativeMock.mockReturnValue(
            enabledMessageSystem as ReturnType<typeof useMessageSystemWrappedNative>,
        );
    });

    it.each(['continue', 'cancel'] as const)(
        'reports a wrap simulation decision (%s)',
        async action => {
            const step = mockYieldWrappedNativeStepResult();
            step.simulation.preparedTx = {
                amount: '1',
                unsignedTransaction: 'prepared-transaction',
            };
            useYieldWrappedNativeStepMock.mockReturnValue(step);
            const { result, analytics } = await renderWrapController();

            if (result.current.status !== 'ready' || !result.current.simulationSheet) {
                throw new Error('Simulation sheet is not ready');
            }
            const sheet = result.current.simulationSheet;
            await act(() => sheet[action === 'continue' ? 'onConfirm' : 'onCancel']());

            expect(analytics.report).toHaveBeenCalledWith({
                type: 'yield/deposit',
                payload: {
                    action,
                    type: 'tx-simulation-modal',
                    networkSymbol: resolvedYieldFlowData.account.symbol,
                    vaultId: resolvedYieldFlowData.vault.id,
                },
            });
            expect(
                step.simulation[
                    action === 'continue' ? 'handleConfirmSimulation' : 'handleCancelSimulation'
                ],
            ).toHaveBeenCalledTimes(1);
        },
    );

    it('reports loading for a vault that is not wrapped-native', async () => {
        useYieldFlowDataMock.mockReturnValue({
            ...resolvedYieldFlowData,
            isWrappedNativeVault: false,
        } as ResolvedYieldFlowData);

        const { result } = await renderWrapController();

        expect(result.current.status).toBe('loading');
    });

    it('builds the pending modal from the live pending transaction, not the retained one', async () => {
        const step = mockYieldWrappedNativeStepResult();
        useYieldWrappedNativeStepMock.mockReturnValue(step);

        const { result } = await renderWrapController();

        if (result.current.status !== 'ready') throw new Error('not ready');
        expect(result.current.pendingModal?.pendingTransaction).toBe(step.pendingTransaction);
        expect(result.current.pendingModal?.pendingTransaction).not.toBe(
            step.displayedPendingTransaction,
        );
    });

    it('freezes the reserve into the deposit session', async () => {
        await renderWrapController();

        expect(useYieldDepositGasReserveMock).toHaveBeenCalledWith({
            account: resolvedYieldFlowData.account,
            isWrappedNativeVault: true,
            tokenContractAddress: resolvedYieldFlowData.token.contractAddress,
            flowKey: resolvedYieldFlowData.flowKey,
        });
    });

    it('offers the balance minus the recommended reserve as Max and confirms the reserve kept', async () => {
        useYieldWrappedNativeStepMock.mockReturnValue(
            mockYieldWrappedNativeStepResult({ amountValue: '0.195', isStepPending: false }),
        );

        const { result } = await renderWrapController();

        if (result.current.status !== 'ready') throw new Error('not ready');
        expect(result.current.amountInput.balance).toBe('0.2');
        expect(result.current.amountInput.maxAmount).toBe('0.195');
        expect(result.current.amountInput.isDisabled).toBe(false);
        expect(result.current.feeReserve).toEqual({
            amount: '0.005',
            isInsufficient: false,
            wrapStatus: 'kept',
        });
        expect(result.current.footer.isSubmitDisabled).toBe(false);
    });

    it('recommends the reserve when the amount eats into it', async () => {
        useYieldWrappedNativeStepMock.mockReturnValue(
            mockYieldWrappedNativeStepResult({ amountValue: '0.199', isStepPending: false }),
        );

        const { result } = await renderWrapController();

        if (result.current.status !== 'ready') throw new Error('not ready');
        expect(result.current.feeReserve.wrapStatus).toBe('below');
        expect(result.current.footer.isSubmitDisabled).toBe(false);
    });

    it('blocks the wrap while the balance does not exceed the recommended reserve', async () => {
        useYieldFlowDataMock.mockReturnValue(buildFlowData('0.005'));
        useYieldWrappedNativeStepMock.mockReturnValue(
            mockYieldWrappedNativeStepResult({ amountValue: '', isStepPending: false }),
        );

        const { result } = await renderWrapController();

        if (result.current.status !== 'ready') throw new Error('not ready');
        expect(result.current.amountInput.maxAmount).toBe('0');
        expect(result.current.amountInput.isDisabled).toBe(true);
        expect(result.current.feeReserve.isInsufficient).toBe(true);
        expect(result.current.footer.isSubmitDisabled).toBe(true);
    });

    it('keeps the pending wrap visible without opening approval when restricted', async () => {
        const step = mockYieldWrappedNativeStepResult();
        useYieldWrappedNativeStepMock.mockReturnValue(step);
        const { result, rerender } = await renderWrapController(mockRestrictedEarnRegion);

        if (result.current.status !== 'ready') throw new Error('not ready');
        expect(result.current.pendingModal?.pendingTransaction).toBe(step.pendingTransaction);

        useYieldWrappedNativeStepMock.mockReturnValue(
            mockYieldWrappedNativeStepResult({
                session: mockYieldSessionState({ step: 'approve' }),
                pendingTransaction: undefined,
                isStepPending: false,
            }),
        );
        await rerender({});
        expect(mockReplace).not.toHaveBeenCalled();
    });

    it('replaces the screen with the approval once the wrap step resolves', async () => {
        useYieldWrappedNativeStepMock.mockReturnValue(
            mockYieldWrappedNativeStepResult({
                session: mockYieldSessionState({ step: 'approve' }),
            }),
        );

        await renderWrapController();

        expect(mockReplace).toHaveBeenCalledWith(
            YieldStackRoutes.YieldDepositApproval,
            mockRouteParams,
        );
    });
});
