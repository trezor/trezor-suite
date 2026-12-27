import { type TranslationKey } from '@suite/intl';
import { type PlainMessageUndo, notificationsActions } from '@suite-common/toast-notifications';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

/**
 * A plain confirmation toast, such as "Account updated". Given an `undo`, the toast offers to take
 * the change back.
 */
export const useDetailsToast = () => {
    const { dispatch } = useServices(injectDispatch);

    return (translationKey: TranslationKey, undo?: PlainMessageUndo) =>
        dispatch(notificationsActions.addToast({ type: 'plain-message', translationKey, undo }));
};
