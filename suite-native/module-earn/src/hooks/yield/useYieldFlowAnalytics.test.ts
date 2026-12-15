import { asDeviceKey } from '@suite-common/suite-types';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { deviceAuthorizationInitialState } from '@suite-native/device-authorization';
import { act, renderHookWithStoreProvider } from '@suite-native/test-utils-store';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { useYieldFlowAnalytics } from './useYieldFlowAnalytics';

const ethSymbol = asNetworkSymbol('eth');
const VAULT_ID = 'morpho-vault-id';

const renderFlowAnalytics = async (
    context: Parameters<typeof useYieldFlowAnalytics>[0] = {
        networkSymbol: ethSymbol,
        vaultId: VAULT_ID,
    },
    isDeviceConnected = true,
) => {
    const services: NativeAnalyticsDep = {
        analytics: mockNativeAnalytics(jest.fn()),
    };

    const view = await renderHookWithStoreProvider(useYieldFlowAnalytics, {
        initialProps: context,
        services,
        preloadedState: {
            deviceAuthorization: deviceAuthorizationInitialState,
            device: {
                selectedDevice: { key: asDeviceKey('device-key'), connected: isDeviceConnected },
            },
        },
    });

    return { ...view, analytics: services.analytics };
};

describe('useYieldFlowAnalytics', () => {
    it.each([true, false])(
        'reports the connection state at submit (connected=%s)',
        async connected => {
            const { result, analytics } = await renderFlowAnalytics(undefined, connected);

            await act(() => {
                result.current.reportDeposit({ action: 'continue', type: 'approve' });
                result.current.reportWithdraw({ action: 'continue', type: 'withdraw' });
            });

            expect(analytics.report).toHaveBeenCalledTimes(2);
            for (const [event] of jest.mocked(analytics.report).mock.calls) {
                expect(event).toMatchObject({
                    payload: { deviceStatus: connected ? 'connected' : 'disconnected' },
                });
            }
        },
    );

    it('reports an interaction with the bound flow context', async () => {
        const { result, analytics } = await renderFlowAnalytics();

        await act(() => {
            result.current.reportInteraction({ element: 'deposit-max' });
        });

        expect(analytics.report).toHaveBeenCalledWith({
            type: 'yield/interaction',
            payload: { element: 'deposit-max', networkSymbol: ethSymbol, vaultId: VAULT_ID },
        });
    });

    it('reports a deposit event including extra payload fields', async () => {
        const { result, analytics } = await renderFlowAnalytics();

        await act(() => {
            result.current.reportDeposit({
                action: 'continue',
                type: 'deposit',
                wrappedNative: true,
            });
        });

        expect(analytics.report).toHaveBeenCalledWith({
            type: 'yield/deposit',
            payload: {
                action: 'continue',
                type: 'deposit',
                wrappedNative: true,
                networkSymbol: ethSymbol,
                vaultId: VAULT_ID,
                deviceStatus: 'connected',
            },
        });
    });

    it('reports a withdraw event with the operation', async () => {
        const { result, analytics } = await renderFlowAnalytics();

        await act(() => {
            result.current.reportWithdraw({
                action: 'cancel',
                type: 'unwrap',
                operation: 'redeem',
            });
        });

        expect(analytics.report).toHaveBeenCalledWith({
            type: 'yield/withdraw',
            payload: {
                action: 'cancel',
                type: 'unwrap',
                operation: 'redeem',
                networkSymbol: ethSymbol,
                vaultId: VAULT_ID,
            },
        });
    });

    it('rebinds the context after a rerender', async () => {
        const { result, analytics, rerender } = await renderFlowAnalytics({
            networkSymbol: undefined,
            vaultId: undefined,
        });

        await act(() => rerender({ networkSymbol: ethSymbol, vaultId: VAULT_ID }));

        await act(() => {
            result.current.reportInteraction({ element: 'withdraw-max', value: 'asset' });
        });

        expect(analytics.report).toHaveBeenCalledWith({
            type: 'yield/interaction',
            payload: {
                element: 'withdraw-max',
                value: 'asset',
                networkSymbol: ethSymbol,
                vaultId: VAULT_ID,
            },
        });
    });
});
