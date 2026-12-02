import { configureStore } from '@reduxjs/toolkit';

import { type ToastPayload, notificationsActions } from '@suite-common/toast-notifications';
import { asNetworkSymbol } from '@suite-common/wallet-config';

import { dismissToast, showToast } from '#src/components/suite/notifications/Toaster/toastEngine';
import { toastMiddleware } from '#src/middlewares/suite/toastMiddleware';

jest.mock('#src/components/suite/notifications/Toaster/toastEngine', () => ({
    dismissToast: jest.fn(),
    showToast: jest.fn(),
}));

const stakeToastPayload = (stage: 'pending' | 'confirmed'): ToastPayload => ({
    type: 'tx-staked',
    stage,
    descriptor: 'descriptor',
    symbol: asNetworkSymbol('eth'),
    txid: 'txid',
});

const stakeToast = (stage: 'pending' | 'confirmed', id: number) => ({
    ...notificationsActions.addToast(stakeToastPayload(stage)).payload,
    id,
});

const initStore = () =>
    configureStore({
        reducer: () => ({}),
        middleware: getDefaultMiddleware =>
            getDefaultMiddleware({ serializableCheck: false }).concat(toastMiddleware),
    });

describe('toastMiddleware', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('shows an added toast', () => {
        const store = initStore();

        store.dispatch(notificationsActions.addToast(stakeToastPayload('pending')));

        expect(showToast).toHaveBeenCalledWith(expect.objectContaining({ stage: 'pending' }));
    });

    it('dismisses a closed toast', () => {
        const store = initStore();

        store.dispatch(notificationsActions.close(1));

        expect(dismissToast).toHaveBeenCalledWith(1);
    });

    it('dismisses removed toasts, so a replaced stage does not stay on screen', () => {
        const store = initStore();

        store.dispatch(
            notificationsActions.remove([stakeToast('pending', 1), stakeToast('confirmed', 2)]),
        );

        expect(dismissToast).toHaveBeenCalledWith(1);
        expect(dismissToast).toHaveBeenCalledWith(2);
    });

    it('dismisses a single removed toast', () => {
        const store = initStore();

        store.dispatch(notificationsActions.remove(stakeToast('pending', 3)));

        expect(dismissToast).toHaveBeenCalledWith(3);
    });
});
