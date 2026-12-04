import { type TranslationKey } from '@suite/intl';
import { type NotificationEntry, notificationsActions } from '@suite-common/toast-notifications';
import { createMiddleware } from '@trezor/redux-utils';

import { dismissToast, showToast } from '#src/components/suite/notifications/Toaster/toastEngine';

export const toastMiddleware = createMiddleware((action, { next }) => {
    if (notificationsActions.close.match(action)) {
        dismissToast(action.payload);
    }

    // A toast replaced by a newer stage of the same flow (e.g. a pending stake that confirms) is
    // removed from the store; without this it would stay on screen next to its replacement.
    if (notificationsActions.remove.match(action)) {
        const removed = Array.isArray(action.payload) ? action.payload : [action.payload];
        removed.forEach(({ id }) => dismissToast(id));
    }

    if (notificationsActions.addToast.match(action)) {
        showToast(action.payload as NotificationEntry<TranslationKey>);
    }

    return next(action);
});
