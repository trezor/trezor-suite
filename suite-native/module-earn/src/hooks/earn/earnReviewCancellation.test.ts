import { sendFormActions } from '@suite-common/wallet-core';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { act, renderHookWithStoreProvider } from '@suite-native/test-utils-store';
import TrezorConnect, { DEVICE } from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { createDeferred } from '@trezor/utils';

import { useEarnReviewBackNavigation } from './useEarnReviewBackNavigation';
import { useYieldReviewLifecycle } from '../yield/useYieldReviewLifecycle';

type RemoveEvent = { data: { action: { type: string } }; preventDefault: () => void };
const mockNavigation = {
    addListener: jest.fn<() => void, [string, (event: RemoveEvent) => void]>(),
    isFocused: jest.fn(() => true),
    dispatch: jest.fn(),
    goBack: jest.fn(),
    setOptions: jest.fn(),
};
const mockRequestAccess = jest.fn();
const mockReportSigningCancel = jest.fn();
const mockHideAlert = jest.fn();
const mockShowCancellationAlert = jest.fn();
const mockAccount = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const mockSerializedTx = { tx: 'test-signed-transaction' };
let mockIsSigned = true;
let mockIsPushing = false;

jest.mock('@suite-native/device-mutex', () => ({
    requestPrioritizedDeviceAccess: (sign: () => Promise<unknown>) => mockRequestAccess(sign),
}));

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => mockNavigation,
}));
jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    selectAccountByKey: () => mockAccount,
    selectSendSerializedTx: () => (mockIsSigned ? mockSerializedTx : undefined),
    cancelSignSendFormTransactionThunk: () => ({ type: 'test/cancel-signing' }),
}));
jest.mock('@suite-native/transaction-management', () => ({
    ...jest.requireActual('@suite-native/transaction-management'),
    selectIsTransactionReviewInProgress: () => true,
    useShowReviewCancellationAlert: () => mockShowCancellationAlert,
    useConfirmReviewCancellation: () => mockShowCancellationAlert,
}));
jest.mock('@suite-native/alerts', () => ({
    ...jest.requireActual('@suite-native/alerts'),
    useAlert: () => ({ hideAlert: mockHideAlert }),
}));

const useStakingReviewNavigation = () =>
    useEarnReviewBackNavigation({
        formType: 'stake',
        accountKey: mockAccount.key,
        isPushing: mockIsPushing,
    });

const useYieldReviewNavigation = (flow: 'approve' | 'yield') => {
    const signingStatus = mockIsSigned ? 'signed' : 'signing';

    return useYieldReviewLifecycle({
        networkSymbol: mockAccount.symbol,
        status: mockIsPushing ? 'sending' : signingStatus,
        reportSigningCancel: mockReportSigningCancel,
        approval:
            flow === 'approve' ? { flowKey: 'test-flow', transactionType: 'approve' } : undefined,
    });
};

const renderNavigation = async <T>(useReviewNavigation: () => T) => {
    const services: NativeAnalyticsDep = { analytics: mockNativeAnalytics() };
    const view = await renderHookWithStoreProvider(() => useReviewNavigation(), { services });
    const listener = mockNavigation.addListener.mock.calls
        .filter(([event]) => event === 'beforeRemove')
        .at(-1)?.[1];
    if (!listener) throw new Error('Missing review removal listener');

    const remove = async (type = 'GO_BACK') => {
        const preventDefault = jest.fn();
        await act(() => {
            listener({ data: { action: { type } }, preventDefault });
        });

        return preventDefault;
    };

    return { ...view, analytics: services.analytics, remove };
};

const mockSignature = (requestStatus: 'fulfilled' | 'rejected') => ({
    type: `test/sign/${requestStatus}`,
    meta: { requestId: 'test-request', requestStatus },
});

const renderCancellation = (flow: 'stake' | 'yield' | 'approve') =>
    flow === 'stake'
        ? renderNavigation(useStakingReviewNavigation)
        : renderNavigation(() => useYieldReviewNavigation(flow));

beforeEach(() => {
    jest.clearAllMocks();
    mockIsSigned = true;
    mockIsPushing = false;
    mockNavigation.isFocused.mockReturnValue(true);
    mockNavigation.addListener.mockReturnValue(jest.fn());
    mockShowCancellationAlert.mockResolvedValue({ wasReviewCanceled: true });
});

afterEach(() => jest.restoreAllMocks());

describe.each(['stake', 'yield', 'approve'] as const)(
    '%s review cancellation and navigation',
    flow => {
        it('prevents an iOS swipe from bypassing the cancellation prompt', async () => {
            await renderCancellation(flow);

            expect(mockNavigation.setOptions).toHaveBeenCalledWith({ gestureEnabled: false });
        });

        it('reports a confirmed signed review cancellation exactly once', async () => {
            const { analytics, remove } = await renderCancellation(flow);
            await remove();
            await remove();

            expect(analytics.report).toHaveBeenCalledTimes(1);
            expect(analytics.report).toHaveBeenCalledWith({
                type: 'transaction/cancel',
                payload: {
                    txType: flow === 'stake' ? 'stake' : 'yield',
                    networkSymbol: 'eth',
                    stage: 'review',
                },
            });
        });

        it('does not report cancellation when the user keeps editing', async () => {
            mockShowCancellationAlert.mockResolvedValue({ wasReviewCanceled: false });
            const { analytics, remove } = await renderCancellation(flow);
            await remove();

            expect(analytics.report).not.toHaveBeenCalled();
        });

        it('does not report a successful review exit as cancellation', async () => {
            const { analytics, remove, result } = await renderCancellation(flow);
            await act(() => result.current.markReviewNavigationSuccess());
            await remove();

            expect(analytics.report).not.toHaveBeenCalled();
        });

        it('does not report an unsigned review as a signed review cancellation', async () => {
            mockIsSigned = false;
            const { analytics, remove } = await renderCancellation(flow);
            await remove();

            expect(analytics.report).not.toHaveBeenCalled();
        });

        it('does not report a background screen removed from the stack', async () => {
            mockNavigation.isFocused.mockReturnValue(false);
            const { analytics, remove } = await renderCancellation(flow);
            await remove();

            expect(analytics.report).not.toHaveBeenCalled();
        });

        it('does not report cancellation after sending has started', async () => {
            mockIsPushing = true;
            const { analytics, remove } = await renderCancellation(flow);
            await remove();

            expect(analytics.report).not.toHaveBeenCalled();
        });

        it.each(['REPLACE', 'RESET', 'POP', 'POP_TO'])(
            'does not count a programmatic %s as user cancellation',
            async type => {
                const { analytics, remove } = await renderCancellation(flow);
                await remove(type);

                expect(analytics.report).not.toHaveBeenCalled();
            },
        );
    },
);

describe.each(['yield', 'approve'] as const)('%s review lifecycle', flow => {
    it('ignores a stale alert when the device has already closed the review', async () => {
        mockIsSigned = false;
        const decision = createDeferred<{ wasReviewCanceled: boolean }>();
        mockShowCancellationAlert.mockReturnValue(decision.promise);
        const { result, remove, unmount } = await renderNavigation(() =>
            useYieldReviewNavigation(flow),
        );
        await remove();
        await act(() => result.current.leaveReviewFromDeviceCancel());
        await unmount();
        expect(mockHideAlert).toHaveBeenCalledWith('reviewCancellation');
        await act(() => decision.resolve({ wasReviewCanceled: true }));

        expect(mockNavigation.goBack).toHaveBeenCalledTimes(1);
        expect(mockNavigation.dispatch).not.toHaveBeenCalled();
    });

    it.each(['leave', 'disconnect'])(
        'skips queued signing on %s without interrupting the current device request',
        async reason => {
            mockIsSigned = false;
            const lock = createDeferred<void>();
            mockRequestAccess.mockImplementation(async sign => {
                await lock.promise;

                return { success: true, payload: await sign() };
            });
            const cancel = jest.spyOn(TrezorConnect, 'cancel').mockImplementation(() => undefined);
            const { result, remove, unmount } = await renderNavigation(() =>
                useYieldReviewNavigation(flow),
            );
            const sign = jest.fn();
            const queued = result.current.requestSignature(sign);
            if (reason === 'disconnect') await unmount();
            else await remove();
            lock.resolve();
            await queued;
            expect(cancel).not.toHaveBeenCalled();
            expect(sign).not.toHaveBeenCalled();
            expect(mockReportSigningCancel).toHaveBeenCalledTimes(reason === 'disconnect' ? 0 : 1);
        },
    );

    it('interrupts active signing once on confirmed cancellation', async () => {
        mockIsSigned = false;
        const signature = createDeferred<void>();
        mockRequestAccess.mockImplementation(async sign => ({
            success: true,
            payload: await sign(),
        }));
        const cancel = jest.spyOn(TrezorConnect, 'cancel').mockImplementation(() => undefined);
        const { result, remove } = await renderNavigation(() => useYieldReviewNavigation(flow));
        const active = result.current.requestSignature(() => signature.promise);
        await remove();
        await remove();
        signature.resolve();
        await active;
        expect(cancel).toHaveBeenCalledTimes(1);
        expect(mockNavigation.dispatch).toHaveBeenCalledTimes(1);
    });

    it.each([
        ['leave', 2],
        ['disconnect', 1],
    ] as const)(
        'a device request that starts after %s gets %i cancel calls',
        async (reason, cancelCount) => {
            mockIsSigned = false;
            const signature = createDeferred<void>();
            mockRequestAccess.mockImplementation(async sign => ({
                success: true,
                payload: await sign(),
            }));
            const cancel = jest.spyOn(TrezorConnect, 'cancel').mockImplementation(() => undefined);
            const on = jest.spyOn(TrezorConnect, 'on');
            const off = jest.spyOn(TrezorConnect, 'off');
            const { result, remove, unmount } = await renderNavigation(() =>
                useYieldReviewNavigation(flow),
            );
            const active = result.current.requestSignature(() => signature.promise);
            const requestButton = on.mock.calls.find(([event]) => event === DEVICE.BUTTON)?.[1] as
                (() => void) | undefined;
            if (!requestButton) throw new Error('Missing device button listener');

            requestButton();
            expect(cancel).not.toHaveBeenCalled();

            if (reason === 'disconnect') await unmount();
            else await remove();
            requestButton();
            expect(cancel).toHaveBeenCalledTimes(cancelCount);
            expect(off).not.toHaveBeenCalled();

            signature.resolve();
            await active;
            expect(off).toHaveBeenCalledWith(DEVICE.BUTTON, requestButton);
        },
    );

    it.each(['fulfilled', 'rejected'] as const)(
        'drops a %s signature that arrives after the review was left',
        async requestStatus => {
            mockIsSigned = false;
            const signature = createDeferred<unknown>();
            mockRequestAccess.mockImplementation(async sign => ({
                success: true,
                payload: await sign(),
            }));
            jest.spyOn(TrezorConnect, 'cancel').mockImplementation(() => undefined);
            const clearSignature = jest.spyOn(sendFormActions, 'clearSignedTransactionData');
            const { result, remove } = await renderNavigation(() => useYieldReviewNavigation(flow));
            const active = result.current.requestSignature(() => signature.promise);
            await remove();
            signature.resolve(mockSignature(requestStatus));

            expect(await active).toBeUndefined();
            expect(clearSignature).toHaveBeenCalledTimes(
                flow === 'approve' && requestStatus === 'fulfilled' ? 1 : 0,
            );
        },
    );

    it('does not offer to cancel a transaction that is being broadcast', async () => {
        mockIsPushing = true;
        const { remove } = await renderNavigation(() => useYieldReviewNavigation(flow));
        const preventDefault = await remove();
        expect(preventDefault).toHaveBeenCalled();
        expect(mockShowCancellationAlert).not.toHaveBeenCalled();
    });
});

describe('approve review lifecycle', () => {
    it('keeps the unsigned approval available when the connection guard replaces review', async () => {
        const clearSignature = jest.spyOn(sendFormActions, 'clearSignedTransactionData');
        const discard = jest.spyOn(sendFormActions, 'discardTransaction');
        const { unmount } = await renderCancellation('approve');
        await unmount();
        expect(discard).not.toHaveBeenCalled();
        expect(clearSignature).toHaveBeenCalledTimes(1);
        expect(mockReportSigningCancel).not.toHaveBeenCalled();
    });
});
