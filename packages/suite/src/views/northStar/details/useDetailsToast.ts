import { type TranslationKey } from '@suite/intl';
import { notificationsActions } from '@suite-common/toast-notifications';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

/** A plain confirmation toast, such as "Account updated". */
export const useDetailsToast = () => {
    const { dispatch } = useServices(injectDispatch);

    return (translationKey: TranslationKey) =>
        dispatch(notificationsActions.addToast({ type: 'plain-message', translationKey }));
};
