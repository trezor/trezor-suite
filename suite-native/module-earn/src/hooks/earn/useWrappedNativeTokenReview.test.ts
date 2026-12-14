import { mockResolvedYieldFlowData } from '@suite-common/wallet-core/mocks';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { deviceAuthorizationInitialState } from '@suite-native/device-authorization';
import { act, renderHookWithStoreProvider } from '@suite-native/test-utils-store';
import { type StaticSessionId } from '@trezor/connect';

import { useWrappedNativeTokenReview } from './useWrappedNativeTokenReview';

const mockSignResponse = jest.fn();

// The review requires the device of the wallet of the account to be connected.
const createConnectedDeviceState = (staticSessionId: StaticSessionId) => {
    const device = {
        key: 'device-key',
        id: 'device-id',
        state: { staticSessionId },
        connected: true,
    };

    return { devices: [device], selectedDevice: device };
};
const mockNavigation = { popTo: jest.fn() };

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => mockNavigation,
}));
jest.mock('@suite-native/device-mutex', () => ({
    requestPrioritizedDeviceAccess: async (fn: () => Promise<unknown>) => ({
        success: true,
        payload: await fn(),
    }),
}));
jest.mock('../yield/useYieldActionReviewBackNavigation', () => ({
    useYieldActionReviewBackNavigation: () => ({
        leaveReviewFromDeviceCancel: jest.fn(),
        markReviewNavigationSuccess: jest.fn(),
    }),
}));
jest.mock('./useHandleEarnReviewError', () => ({ useHandleEarnReviewError: () => jest.fn() }));
jest.mock('./useShowDeviceDisconnectedDuringEarnReviewAlert', () => ({
    useShowDeviceDisconnectedDuringEarnReviewAlert: () => jest.fn(),
}));
jest.mock('./useShowPushTransactionFailedDuringReviewAlert', () => ({
    useShowPushTransactionFailedDuringReviewAlert: () => ({ showReviewAlert: jest.fn() }),
}));
jest.mock('../../thunks/earn/wrappedNativeTokenThunks', () => ({
    signWrappedNativeTokenThunk: () => mockSignResponse,
    pushWrappedNativeTokenThunk: jest.fn(),
}));

describe.each([
    { flowContext: 'standalone', flowType: 'wrap' },
    { flowContext: 'in-flow', flowType: 'unwrap' },
] as const)('$flowContext $flowType review analytics', ({ flowContext, flowType }) => {
    it.each([
        { message: 'tx-cancelled', result: 'cancelled', reportsError: false },
        { message: 'Device communication failed', result: 'failed', reportsError: true },
    ])('classifies $message correctly', async ({ message, result, reportsError }) => {
        mockSignResponse.mockResolvedValue({
            meta: { requestStatus: 'rejected' },
            payload: { error: 'sign-transaction-failed', message },
        });
        const { account, token } = mockResolvedYieldFlowData();
        const services: NativeAnalyticsDep = { analytics: mockNativeAnalytics() };
        const onError = jest.fn();
        const { result: review } = await renderHookWithStoreProvider(
            () =>
                useWrappedNativeTokenReview({
                    account,
                    token,
                    flowType,
                    flowContext,
                    onError,
                    amount: '1',
                    unsignedTransaction: '{}',
                }),
            {
                services,
                preloadedState: {
                    deviceAuthorization: deviceAuthorizationInitialState,
                    device: createConnectedDeviceState(account.deviceState),
                },
            },
        );

        await act(async () => {
            expect(await review.current.startReview()).toBe(result);
        });

        if (reportsError && flowContext === 'standalone') {
            expect(services.analytics.report).toHaveBeenCalledWith({
                type: `yield/${flowType}`,
                payload: {
                    type: 'error',
                    action: 'continue',
                    networkSymbol: 'eth',
                    errorMessage: 'submit-failed',
                },
            });
        } else {
            expect(services.analytics.report).not.toHaveBeenCalled();
        }
        if (reportsError && flowContext === 'in-flow') {
            expect(onError).toHaveBeenCalledWith('submit-failed');
            expect(onError).toHaveBeenCalledTimes(1);
        } else {
            expect(onError).not.toHaveBeenCalled();
        }
    });
});

describe('broadcast of a signed review', () => {
    const finalizeSignedReview = async (onBroadcast?: jest.Mock) => {
        mockSignResponse.mockResolvedValue({
            meta: { requestStatus: 'fulfilled' },
            payload: { nonce: 7, precomposedTransaction: { fee: '21000' } },
        });
        const { account, token } = mockResolvedYieldFlowData();
        const services: NativeAnalyticsDep = { analytics: mockNativeAnalytics() };
        const { result: review } = await renderHookWithStoreProvider(
            () =>
                useWrappedNativeTokenReview({
                    account,
                    token,
                    flowType: 'wrap',
                    flowContext: onBroadcast ? 'in-flow' : 'standalone',
                    onBroadcast,
                    amount: '1',
                    unsignedTransaction: '{}',
                }),
            {
                services,
                preloadedState: {
                    deviceAuthorization: deviceAuthorizationInitialState,
                    device: createConnectedDeviceState(account.deviceState),
                },
            },
        );

        await act(async () => {
            await review.current.startReview();
        });
        await act(() => review.current.finalizeWrappedNativeTokenSubmit('0xtxid'));
    };

    it('hands the signed nonce to the in-flow broadcast callback', async () => {
        const onBroadcast = jest.fn();

        await finalizeSignedReview(onBroadcast);

        expect(onBroadcast).toHaveBeenCalledWith({ txid: '0xtxid', fee: '21000', nonce: 7 });
    });

    it('hands the signed nonce to the standalone pending screen', async () => {
        await finalizeSignedReview();

        expect(mockNavigation.popTo).toHaveBeenCalledWith(
            expect.any(String),
            expect.objectContaining({
                pendingTransaction: expect.objectContaining({
                    txid: '0xtxid',
                    fee: '21000',
                    nonce: 7,
                }),
            }),
        );
    });
});
