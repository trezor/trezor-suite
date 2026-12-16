import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    type NotificationsRootState,
    createNotificationsReducer,
    notificationsActions,
} from '@suite-common/toast-notifications';

import { dismissToast } from '#src/components/suite/notifications/Toaster/toastEngine';
import { toastMiddleware } from '#src/middlewares/suite/toastMiddleware';

jest.mock('#src/components/suite/notifications/Toaster/toastEngine', () => ({
    dismissToast: jest.fn(),
}));

describe('toastMiddleware', () => {
    it('dismisses only the toasts removed from activity', () => {
        const { store } = createTestCompositionRoot<void, NotificationsRootState>({
            reducer: { notifications: createNotificationsReducer().reducer },
            middleware: [toastMiddleware],
            preloadedState: {
                notifications: [
                    { context: 'toast', id: 1, type: 'copy-to-clipboard', seen: true },
                    { context: 'toast', id: 2, type: 'qr-incorrect-address', seen: true },
                    { context: 'toast', id: 3, type: 'copy-to-clipboard', seen: true },
                ],
            },
        }).services;
        const removed = store.getState().notifications.slice(0, 2);

        store.dispatch(notificationsActions.remove(removed));

        expect(dismissToast).toHaveBeenCalledTimes(2);
        expect(dismissToast).toHaveBeenCalledWith(1);
        expect(dismissToast).toHaveBeenCalledWith(2);
    });
});
