import { type TranslationKey } from '@suite/intl';
import { type NotificationEntry, notificationsActions } from '@suite-common/toast-notifications';
import { createMiddleware } from '@trezor/redux-utils';

import { dismissToast, showToast } from '#src/components/suite/notifications/Toaster/toastEngine';

export const toastMiddleware = createMiddleware((action, { next }) => {
    if (notificationsActions.close.match(action)) {
        dismissToast(action.payload);
    }

    if (notificationsActions.remove.match(action)) {
        const entries = Array.isArray(action.payload) ? action.payload : [action.payload];
        entries.forEach(entry => {
            if (entry.context === 'toast') dismissToast(entry.id);
        });
    }

    if (notificationsActions.addToast.match(action)) {
        showToast(action.payload as NotificationEntry<TranslationKey>);
    }

    return next(action);
});
