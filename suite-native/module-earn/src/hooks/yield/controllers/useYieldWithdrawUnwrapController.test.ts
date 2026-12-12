import {
    type ResolvedYieldFlowData,
    type YieldWithdrawOperation,
    getYieldSessionKey,
    initialStablecoinYieldState,
} from '@suite-common/wallet-core';
import { mockResolvedYieldFlowData, mockYieldSessionState } from '@suite-common/wallet-core/mocks';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { deviceAuthorizationInitialState } from '@suite-native/device-authorization';
import { useMessageSystemWrappedNative, useYieldFlowData } from '@suite-native/earn';
import { YieldStackRoutes } from '@suite-native/navigation';
import { act, renderHookWithStoreProvider } from '@suite-native/test-utils-store';

import { useYieldWithdrawUnwrapController } from './useYieldWithdrawUnwrapController';
import { mockYieldWrappedNativeStepResult } from '../../../../mocks/mockYieldWrappedNativeStepResult';
import { useYieldWrappedNativeStep } from '../useYieldWrappedNativeStep';

const mockReplace = jest.fn();
const mockRouteParams = { accountKey: 'account-key', tokenContract: '0xtoken' };

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useIsFocused: () => true,
    useNavigation: () => ({ navigate: jest.fn(), replace: mockReplace }),
    useRoute: () => ({ params: mockRouteParams }),
}));
jest.mock('@suite-native/earn', () => ({
    ...jest.requireActual('@suite-native/earn'),
    useMessageSystemWrappedNative: jest.fn(),
    useYieldFlowData: jest.fn(),
}));
jest.mock('../useYieldWrappedNativeStep');

const useYieldFlowDataMock = jest.mocked(useYieldFlowData);
const useYieldWrappedNativeStepMock = jest.mocked(useYieldWrappedNativeStep);
const useMessageSystemWrappedNativeMock = jest.mocked(useMessageSystemWrappedNative);

const resolvedYieldFlowData = mockResolvedYieldFlowData();

const buildUnwrapStep = (
    overrides: Partial<ReturnType<typeof mockYieldWrappedNativeStepResult>> = {},
) =>
    mockYieldWrappedNativeStepResult({
        session: mockYieldSessionState({ step: 'unwrap' }),
        ...overrides,
    });

const renderUnwrapController = async (operation: YieldWithdrawOperation = 'redeem') => {
    const services: NativeAnalyticsDep = { analytics: mockNativeAnalytics(jest.fn()) };

    const view = await renderHookWithStoreProvider(useYieldWithdrawUnwrapController, {
        services,
        preloadedState: {
            deviceAuthorization: deviceAuthorizationInitialState,
            device: { selectedDevice: { connected: true } },
            wallet: {
                stablecoinYield: {
                    ...initialStablecoinYieldState,
                    withdraw: {
                        [getYieldSessionKey(resolvedYieldFlowData.flowKey)]: mockYieldSessionState({
                            step: 'unwrap',
                            withdrawOperation: operation,
                        }),
                    },
                },
            },
        },
    });

    return { ...view, analytics: services.analytics };
};

describe('useYieldWithdrawUnwrapController', () => {
    it('reports skipping unwrap without cancelling the withdrawal', async () => {
        const { analytics } = await renderUnwrapController();

        await act(() => useYieldWrappedNativeStepMock.mock.calls.at(-1)?.[0].onSkipAnalytics());

        expect(analytics.report).toHaveBeenCalledWith({
            type: 'yield/withdraw',
            payload: {
                type: 'unwrap',
                action: 'skip',
                operation: 'redeem',
                networkSymbol: resolvedYieldFlowData.account.symbol,
                vaultId: resolvedYieldFlowData.vault.id,
            },
        });
    });

    it('attributes an unwrap compose error to the withdraw operation', async () => {
        const { analytics } = await renderUnwrapController('withdraw');

        await act(() =>
            useYieldWrappedNativeStepMock.mock.calls
                .at(-1)?.[0]
                .onComposeError('fee-estimation-failed'),
        );

        expect(analytics.report).toHaveBeenCalledWith({
            type: 'yield/withdraw',
            payload: {
                type: 'error',
                action: 'continue',
                operation: 'withdraw',
                networkSymbol: resolvedYieldFlowData.account.symbol,
                vaultId: resolvedYieldFlowData.vault.id,
                errorMessage: 'unwrap-fee-estimation-failed',
            },
        });
    });

    beforeEach(() => {
        jest.clearAllMocks();
        useYieldFlowDataMock.mockReturnValue(resolvedYieldFlowData);
        useYieldWrappedNativeStepMock.mockReturnValue(buildUnwrapStep());
        useMessageSystemWrappedNativeMock.mockReturnValue({
            isDisabled: false,
            content: undefined,
            variant: undefined,
        } as ReturnType<typeof useMessageSystemWrappedNative>);
    });

    it.each(['continue', 'cancel'] as const)(
        'reports an unwrap simulation decision (%s)',
        async action => {
            const step = buildUnwrapStep();
            step.simulation.preparedTx = {
                amount: '1',
                unsignedTransaction: 'prepared-transaction',
            };
            useYieldWrappedNativeStepMock.mockReturnValue(step);
            const { result, analytics } = await renderUnwrapController();

            if (result.current.status !== 'ready' || !result.current.simulationSheet) {
                throw new Error('Simulation sheet is not ready');
            }
            const sheet = result.current.simulationSheet;
            await act(() => sheet[action === 'continue' ? 'onConfirm' : 'onCancel']());

            expect(analytics.report).toHaveBeenCalledWith({
                type: 'yield/withdraw',
                payload: {
                    action,
                    type: 'tx-simulation-modal',
                    operation: 'redeem',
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

        const { result } = await renderUnwrapController();

        expect(result.current.status).toBe('loading');
    });

    it('builds the pending modal from the retained pending transaction', async () => {
        const step = buildUnwrapStep();
        useYieldWrappedNativeStepMock.mockReturnValue(step);

        const { result } = await renderUnwrapController();

        if (result.current.status !== 'ready') throw new Error('not ready');
        expect(result.current.pendingModal?.pendingTransaction).toBe(
            step.displayedPendingTransaction,
        );
        expect(result.current.pendingModal?.pendingTransaction).not.toBe(step.pendingTransaction);
    });

    it('replaces the screen with the withdraw step when the session is on action', async () => {
        useYieldWrappedNativeStepMock.mockReturnValue(
            buildUnwrapStep({ session: mockYieldSessionState({ step: 'action' }) }),
        );

        await renderUnwrapController();

        expect(mockReplace).toHaveBeenCalledWith(YieldStackRoutes.YieldWithdraw, mockRouteParams);
    });

    it('defers the step navigation while the pending sheet is dismissing', async () => {
        useYieldWrappedNativeStepMock.mockReturnValue(
            buildUnwrapStep({
                isSheetPresented: true,
                session: mockYieldSessionState({ step: 'complete' }),
            }),
        );

        await renderUnwrapController();

        expect(mockReplace).not.toHaveBeenCalled();
    });
});
